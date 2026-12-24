import { test } from 'node:test'
import assert from 'node:assert/strict'

test('discovery uses recent results and planning accepts a scoped four-shot response without media',async t=>{
  // Exercise the adapters offline with fake keys and deterministic provider replies.
  process.env.OPENAI_API_KEY='fixture'
  process.env.BRAVE_SEARCH_API_KEY='fixture'
  process.env.YOUTUBE_API_KEY='fixture'
  const seen=[]
  const copy={label:'INTRODUCING',headline:'One shared calendar',body:'Book a visit'}
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    const {hostname,searchParams}=new URL(url)
    seen.push(hostname)
    if(hostname==='www.googleapis.com') {
      assert.equal(searchParams.get('type'),'video')
      assert.ok(Math.abs(Date.now()-Date.parse(searchParams.get('publishedAfter'))-30*86400000)<30000)
      return Response.json({items:[{id:{videoId:'12345678901'},snippet:{title:'Example video'}}]})
    }
    if(hostname==='api.search.brave.com') {
      assert.equal(searchParams.get('freshness'),'pm')
      return Response.json({web:{results:[
        {title:'A poster',url:'https://instagram.com/p/example?utm_source=web'},
        {title:'Too old',url:'https://example.org/post',page_age:'2018-07-01'},
      ]}})
    }
    assert.equal(hostname,'api.openai.com')
    const body=JSON.parse(options.body)
    assert.equal(body.store,false)
    if(JSON.parse(body.messages[1].content).notes==='Cinetic Studio')
      assert.match(body.messages[0].content,/Start inside the real artwork/)
    const user=JSON.parse(body.messages[1].content)
    assert.ok(!JSON.stringify(user).includes('PRIVATE_MEDIA'))
    const result=user.scenes?{
      concept:'One clear choice',approach:'Hold the logo until the last shot.',
      scenes:user.scenes.map(()=>({...copy,note:'Show one product detail.'})),poster:copy,
    }:{...copy,reason:'Focus on one benefit.'}
    return Response.json({choices:[{message:{content:JSON.stringify(result)}}]})
  })
  const {searchReferences,planAI,reviseAI}=await import('../providers.js')
  const outcomes=await searchReferences({query:'calendar'})
  assert.equal(outcomes.results.length,2)
  assert.ok(outcomes.results.some(r=>r.url==='https://instagram.com/p/example'))
  await searchReferences({query:'calendar'})
  assert.equal(seen.length,2)
  const draft=await planAI({brief:{description:'Launch Relay, a calendar app.',notes:'Arcade 3D',cta:'Get Relay',url:'https://example.com/download',seconds:30,assets:['PRIVATE_MEDIA']}})
  assert.equal(draft.scenes.reduce((sum,scene)=>sum+scene.duration,0),30)
  assert.equal(draft.creative.source,'AI creative director')
  assert.equal(draft.motion.style,'arcade')
  assert.equal(draft.scenes.at(-1).headline,'Get Relay')
  assert.equal(draft.scenes.at(-1).body,'example.com/download')
  const cinetic=await planAI({brief:{description:'Relay helps teams plan releases.',notes:'Cinetic Studio'}})
  assert.equal(cinetic.motion.style,'cinetic')
  assert.equal(cinetic.scenes[1].transition,'bands')
  const proposal=await reviseAI({current:{...copy,headline:'Before',assetId:'PRIVATE_MEDIA'},instruction:'Simplify the headline'})
  assert.deepEqual(proposal.patch,{headline:copy.headline})
})
