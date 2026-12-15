import { durationOf } from './project.js'
import { composition, escape } from './composition.js'

const $ = id => document.getElementById(id)
export const timecode = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`

export function timeline({ assetSources, getProject, showAudio }) {
  const track = $('track-editor')
  const viewport = $('track-window')
  const slider = $('timeline-scale')
  const wave = $('wave')
  let samples
  let pending
  let seconds = 0

  function drawWave() {
    const context = wave.getContext('2d')
    const width = wave.width = Math.min(12000, wave.clientWidth)
    const height = wave.height = wave.clientHeight
    if (!samples || !width) return
    const stride = samples.length * Math.min(1, durationOf(getProject()) / seconds) / width
    context.fillStyle = '#68dac0'
    for (let i = 0; i < width; i += 3) {
      const a = Math.floor(i * stride)
      const b = Math.ceil((i + 3) * stride)
      let peak = 0
      for (let j = a; j < b && j < samples.length; j++) peak = Math.max(peak, samples[j])
      const bar = Math.min(height - 3, Math.max(1, peak * height * 1.3))
      context.fillRect(i, (height - bar) / 2, 1.8, bar)
    }
  }

  function sizeAudio() {
    const end = getProject()?.audio && seconds ? Math.min(1, seconds / durationOf(getProject())) : 1
    $('audio-track').style.width = `${end * 100}%`
    drawWave()
  }

  async function setAudio(bytes, name) {
    const request = pending = Symbol()
    samples = null
    seconds = 0
    $('audio-track').classList.toggle('empty', !bytes)
    $('track-name').textContent = name || '+ Add soundtrack'
    $('mute').disabled = !bytes
    sizeAudio()
    if (!bytes) return
    try {
      const decoder = new OfflineAudioContext(1, 1, 16000)
      const decoded = await decoder.decodeAudioData(bytes.buffer)
      if (pending !== request) return
      seconds = decoded.duration
      const channel = decoded.getChannelData(0)
      samples = new Float32Array(Math.ceil(channel.length / 80))
      for (let i = 0; i < channel.length; i++) {
        const index = Math.floor(i / 80)
        samples[index] = Math.max(samples[index], Math.abs(channel[i]))
      }
      sizeAudio()
    } catch {
      // Native playback can still work for formats unavailable to Web Audio.
    }
  }
  function ruler() {
    const project = getProject()
    if (!project) return
    const duration = durationOf(project)
    const step = [1,2,3,5,10,15,30,60].find(n => n * track.clientWidth / duration >= 74) || 90
    const marks = []
    for (let time = 0; time < duration; time += step) {
      if (time && duration - time < step * .65) break
      marks.push(`<span style="left:${time / duration * 100}%">${timecode(time)}</span>`)
    }
    marks.push(`<span class="end-mark">${timecode(duration)}</span>`)
    $('ruler').innerHTML = marks.join('')
  }
  function render() {
    const project = getProject()
    const duration = durationOf(project)
    $('total-time').textContent = timecode(duration)
    $('scrubber').max = duration
    ruler()
    $('timeline-clips').innerHTML = project.scenes.map((scene, i) => {
      const asset = project.assets.find(item => item.id === scene.assetId)
      const url = asset && assetSources.get(asset.data)
      const strip = url ? `<span class="strip" style="background-image:url('${escape(url)}')"></span>` :
        `<span class="strip">${composition(project, scene, .6, { idPrefix: `clip${i}`, assetSources })}</span>`
      return `<button class="clip" style="width:${100 * scene.duration / duration}%" data-scene-index="${i}" title="${escape(scene.title)} · ${scene.duration}s">
        ${strip}<span class="clip-title">${escape(scene.title)}</span>
      </button>`
    }).join('')
    sizeAudio()
  }
  function follow() {
    const x = $('playhead').offsetLeft
    if (x < viewport.scrollLeft || x > viewport.scrollLeft + viewport.clientWidth) {
      viewport.scrollLeft = x - viewport.clientWidth * .25
    }
  }
  function scale(value) {
    slider.value = value
    track.style.width = `${Number(slider.value)*100}%`
    follow()
  }
  slider.oninput = () => scale(slider.value)
  $('time-in').onclick = () => scale(Number(slider.value) + .5)
  $('time-out').onclick = () => scale(Number(slider.value) - .5)
  $('fit-timeline').onclick = () => scale(1)
  $('track-audio').onclick = $('audio-track').onclick = showAudio
  new ResizeObserver(ruler).observe(track)
  new ResizeObserver(drawWave).observe(wave)
  return { render, follow, setAudio, reset: () => scale(1) }
}
