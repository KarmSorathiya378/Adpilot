import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('production gates the studio, services and exports, while the landing page stays public',async t=>{
  const directory=await mkdtemp(join(tmpdir(),'adpilot-access-'))
  const token=randomBytes(24).toString('hex')
  const child=spawn(process.execPath,['server.js'],{env:{
    PATH:process.env.PATH,HOST:'127.0.0.1',PORT:'3915',ADPILOT_DATA_DIR:directory,
    NODE_ENV:'production',ADPILOT_ACCESS_TOKEN:token,
  }})
  t.after(async()=>{
    child.kill()
    await rm(directory,{force:true,recursive:true})
  })
  const call=(route,opts={})=>fetch('http://127.0.0.1:3915'+route,opts)
  for(let i=0;i<60;i++){
    if(await call('/api/health').then(r=>r.ok).catch(()=>false))break
    await new Promise(resolve=>setTimeout(resolve,100))
  }
  assert.equal((await call('/welcome')).status,200)
  assert.equal((await call('/')).status,401)
  assert.equal((await call('/api/export',{method:'POST'})).status,401)
  assert.equal((await call('/api/capabilities')).status,401)
  const headers={Authorization:'Basic '+Buffer.from('studio:'+token).toString('base64')}
  assert.equal((await call('/',{headers})).status,200)
  assert.equal((await call('/.env',{headers})).status,404)
  assert.equal((await call('/api/export',{method:'POST',body:'{}',headers:{...headers,'Content-Type':'application/json'}})).status,422)
})
