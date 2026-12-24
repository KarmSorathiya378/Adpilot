import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import sharp from 'sharp'
import { composition, posterComposition } from './public/composition.js'
import { AUDIO_DATA, IMAGE_DATA, MAX_ASSET_BYTES, MAX_AUDIO_BYTES, durationOf, outputDimensions } from './public/project.js'

const FPS = 30
export async function normalizeAssets(project) {
  const assets = await Promise.all(project.assets.map(async asset => {
    const [, format, data] = IMAGE_DATA.exec(asset.data)
    const buffer = Buffer.from(data, 'base64')
    if (buffer.length > MAX_ASSET_BYTES) throw new Error('A project image is too large.')
    const image = sharp(buffer, { limitInputPixels: 4_000_000 })
    try {
      const metadata = await image.metadata()
      if (metadata.format !== format || metadata.pages > 1) throw new Error('Invalid format')
      const encoding = format === 'jpeg' ? 'jpeg' : 'png'
      const normalized = await image.rotate().toFormat(encoding).toBuffer()
      return { ...asset, data: `data:image/${encoding};base64,${normalized.toString('base64')}` }
    } catch {
      throw new Error('An image could not be decoded. Upload a static PNG, JPEG, or WebP.')
    }
  }))
  return { ...project, assets }
}

async function* frames(project, width, height, signal, transparent) {
  for (const scene of project.scenes) {
    let lastKey
    let lastFrame
    for (let frame = 0; frame < scene.duration * FPS; frame++) {
      signal.throwIfAborted()
      const svg = composition(project, scene, frame / FPS, { width, height, transparent })
      const key = createHash('sha256').update(svg).digest('base64')
      if (key !== lastKey) {
        const raster=sharp(Buffer.from(svg))
        lastFrame=await (transparent ? raster.ensureAlpha() : raster.flatten({background:'#100d19'}).removeAlpha()).raw().toBuffer()
        lastKey = key
      }
      yield lastFrame
    }
  }
}

async function prepareSoundtrack(audio, directory) {
  const match = AUDIO_DATA.exec(audio.data)
  if (!match) throw new Error('The soundtrack encoding is invalid.')
  const [, kind, source] = match
  const buffer = Buffer.from(source, 'base64')
  const format = kind === 'mpeg' ? 'mp3' : 'wav'
  const header = format === 'mp3'
    ? buffer.subarray(0, 3).toString() === 'ID3' || (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0)
    : buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WAVE'
  if (buffer.length < 12 || buffer.length > MAX_AUDIO_BYTES || !header) throw new Error('Choose a valid MP3 or WAV soundtrack under 2 MB.')
  const path = join(directory, 'soundtrack')
  await writeFile(path, buffer, { mode: 0o600 })
  return ['-protocol_whitelist', 'file,pipe', '-f', format, '-i', path]
}

export async function renderProject(project, quality, path, signal = AbortSignal.timeout(900_000), footage) {
  if (project.cinema && project.cinema.mode!=='local' && !footage) throw Error('Generate footage first.')
  const [width, height] = outputDimensions(project.aspect, quality)
  const audio = project.audio
  const soundtrack = audio ? await prepareSoundtrack(audio, dirname(path)) : []
  const source = footage ? [
    '-protocol_whitelist','file','-f','mov','-i',footage,
    '-filter_complex',`[1:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1,fps=${FPS},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop_duration=15[plate];[plate][0:v]overlay=shortest=1:format=auto,format=yuv420p[composite]`,
  ] : []
  // Overlay frames may have a zero-duration final packet. Give the muxer
  // an explicit constant cadence so the last frame occupies its full 1/30 s.
  const mapping=footage ? ['-map','[composite]','-r',String(FPS),'-fps_mode','cfr'] : ['-map','0:v:0']
  const output = audio ? [
    '-map', footage?'2:a:0':'1:a:0', '-af', `volume=${audio.volume},afade=t=in:d=0.2`,
    '-c:a', 'aac', '-b:a', '160k', '-t', String(durationOf(project)),
  ] : ['-an']
  const ffmpeg = spawn(process.env.FFMPEG_PATH || 'ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-y',
    '-f', 'rawvideo', '-pixel_format', footage?'rgba':'rgb24', '-video_size', `${width}x${height}`, '-framerate', String(FPS),
    '-i', 'pipe:0', ...source, ...soundtrack, ...mapping, ...output, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19',
    '-pix_fmt', 'yuv420p', '-threads', '2', '-movflags', '+faststart', path,
  ], { stdio: ['pipe', 'ignore', 'pipe'], signal, killSignal: 'SIGKILL' })
  let stderr = ''
  ffmpeg.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-2400) })
  const processDone = new Promise((resolve, reject) => {
    ffmpeg.on('error', reject)
    ffmpeg.on('close', code => code === 0 ? resolve() : reject(new Error(stderr || `FFmpeg exited with status ${code}.`)))
  })
  const frameDone = pipeline(Readable.from(frames(project, width, height, signal, Boolean(footage)), { objectMode: false }), ffmpeg.stdin, { signal })
  try {
    await Promise.all([frameDone, processDone])
  } catch (error) {
    ffmpeg.kill('SIGKILL')
    await Promise.allSettled([frameDone, processDone])
    throw error
  }
}

export async function renderPoster(project, quality) {
  const svg = posterComposition(project, { quality })
  return sharp(Buffer.from(svg)).png().toBuffer()
}
