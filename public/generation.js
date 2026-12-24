// Sessions remember the ticket across dialog closes. Never save the ticket in a
// portable draft or automatically submit a second paid job on a network failure.
const $=id=>document.getElementById(id)
const storage='adpilot-video-session'
export const cloudMode=p=>Boolean(p.cinema && p.cinema.mode!=='local')
function previous() {
  try { return JSON.parse(sessionStorage.getItem(storage)) } catch { return null }
}
const keyOf=(p,seconds)=>JSON.stringify([p.cinema.mode,p.cinema.prompt,p.aspect,seconds])
export function exportOptions(p,seconds,enabled) {
  const paid=cloudMode(p)
  const job=previous()
  const reuse=paid && job?.key===keyOf(p,seconds)
  $('credit-info').hidden=!paid
  $('credit-confirm').checked=false
  $('credit-confirm').required=paid && !reuse
  $('credit-agree').hidden=!paid || reuse
  $('credit-new').hidden=!reuse
  $('export-submit').disabled=paid && (!enabled || seconds<4 || seconds>15)
  $('export-submit').textContent=!paid?'Render MP4':reuse?'Resume or re-export':'Generate with MiniMax'
  $('credit-details').textContent=!enabled?'MiniMax needs a server API key. Choose Local light study in Visuals for a free preview.':
    seconds<4 || seconds>15?'Adjust the timeline to 4–15 seconds for MiniMax H3.':
    reuse?'Reuse the previous job. Starting a new take may incur another charge.':
    'MiniMax H3 receives the visual prompt, aspect and duration. Uploaded images stay in AdPilot. Check the visual prompt before submitting. Closing stops polling but the provider may still bill the job.'
  $('credit-new').onclick=()=>{
    sessionStorage.removeItem(storage)
    exportOptions(p,seconds,enabled)
  }
}

export async function obtainFootage(p,seconds,request,notify,signal) {
  if(!cloudMode(p))return
  const key=keyOf(p,seconds)
  let job=previous()
  if(job?.key!==key) {
    if(!$('credit-confirm').checked)throw Error('Confirm credit use first.')
    notify('Submitting one generation to MiniMax…')
    // Keep this short request alive even if the dialog is closed, so a
    // successful creation can still be resumed with the returned ticket.
    $('credit-confirm').checked=false
    const {ticket}=await request('/api/cinema/start',{cinema:p.cinema,aspect:p.aspect,seconds,approved:true})
    job={key,ticket}
    sessionStorage.setItem(storage,JSON.stringify(job))
  }
  for(let i=0;i<240;i++){
    signal.throwIfAborted()
    const {status}=await request('/api/cinema/status',{ticket:job.ticket},signal)
    if(status==='succeeded')return job.ticket
    if(status==='failed'||status==='cancelled')throw Error('MiniMax job '+status+'. Reopen export to start a new take.')
    notify('MiniMax H3 · '+status+' · close to pause polling')
    await new Promise(resolve=>setTimeout(resolve,5000))
  }
  throw Error('Still waiting for MiniMax. Reopen export to resume polling.')
}
