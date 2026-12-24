# AdPilot

**AdPilot turns a short product brief into an editable video ad and a matching social poster.** Start with a sentence, review the creative direction, and decide which images, music, and claims belong in the campaign.

## Start the studio

Install Node.js 22.13 or newer, FFmpeg with libx264, ffprobe, and DejaVu Sans. On Debian or Ubuntu use `sudo apt-get install ffmpeg fonts-dejavu-core`.

```sh
git clone https://github.com/KarmSorathiya378/Adpilot.git
cd Adpilot
npm install
npm start
```

Open the [studio](http://127.0.0.1:3000/) or the [playable introduction](http://127.0.0.1:3000/welcome). A fresh browser opens a five-scene Aura Pro campaign. The demo includes product illustrations and an original synthesized soundtrack generated in the browser. Choose **Projects** to return to a draft or open another example.

## Campaign workflow

1. Choose **New**. Describe the product, its audience, and the action viewers should take. Add an exact length and aspect ratio if you know the placement.
2. Review the proposed storyboard in **Direction**. Check assumptions and edit one scene at a time. A separate campaign variant preserves the original.
3. Use **Assets** to add genuine product screenshots, photos, and logos. Use **Audio** to attach a track you can publish.
4. Open **Inspire** to save public ad references. Write original notes on pacing, composition, or typography. Reference media stays at its source.
5. Scrub the timeline, review **Checks**, and export an MP4. Open **Poster** to revise and export a PNG.
6. Review the specific export with a score, category, and reason. Low ratings can lead directly to a revision request.

## Prompt-driven motion

In a new campaign, describe the product in the brief and put the visual direction in **Creative notes**. The Studio planner recognizes these English cues locally. The same motion settings apply when the optional AI planner writes copy.

| Example direction | Result |
| --- | --- |
| Fast, gamified 3D with four animated agents and a rotating laptop | Arcade 3D with an articulated cast, flight trails, a tunnel and a laptop reveal |
| Slow 3D product reveal on a laptop | Studio 3D with rotating geometry and a hinged laptop |
| Kinetic typography, motion graphics and sweep transitions | Animated type, radial graphics and a staggered wipe |

Use **Visuals** to adjust motion style, pace, screen and the arcade cast size (one to six). Edit transitions per scene. Assign a real image to the product scene, and optionally another to the opening. The renderer projects the supplied images onto a screen. It does not invent application interactions. Full-bleed photos keep their original layout.

Studio animation is procedural. The planner chooses among built-in models and animations. It cannot synthesize arbitrary 3D objects from a description. The preview and server share one time-based SVG renderer. Motion settings travel in the draft backup, and older drafts open with Classic motion. Open new animated backups in a version with motion support.

## Cinetic Studio

Include **Cinetic Studio** in the campaign brief or creative notes. The local planner writes product-focused shot directions, assigns staggered transitions and keeps the final CTA still. To change an existing draft's rendering while keeping its copy, choose **Visuals → Studio animation → Campaign motion → Cinetic Studio**. For existing scenes choose **Cinetic bands** to exchange strips of outgoing and arriving pictures. Adjust pace and band count in Visuals.

Assign a real opening capture and a workspace image to the product scene. The benefit scene reuses that product image for the moving rows. A poster uses the same treatment. The editor, MP4 and backup need no additional packages. The optional AI planner also receives Cinetic direction for these briefs. MiniMax is a separate engine.

Review an exported video with Python 3, NumPy, FFmpeg and ffprobe installed. The report path must be new.

```sh
npm run review:pace -- movie.mp4 --tail 1.2 --out pace.json
```

The report identifies passages to check visually. The [AdPilot agent guide](.agents/skills/cinetic-studio/SKILL.md) and [source notes](vendor/cinetic/README.md) document the adaptation of [Leonxlnx/cinetic](https://github.com/Leonxlnx/cinetic).

## Free-form video generation

Choose **Visuals → Video engine**. The two MiniMax modes accept a visual prompt of up to 3,000 characters, independently of the Studio planner. Set `MINIMAX_API_KEY` in the server environment and restart AdPilot. Keep provider keys out of drafts and the browser. A paid generation starts only after confirmation in Export.

| Mode | Output |
| --- | --- |
| MiniMax footage only | Send your prompt unchanged to MiniMax H3. Use this for a standalone shot without campaign text or product layers. |
| MiniMax + campaign | Request a continuous background with clear space. Composite the current storyboard text and authentic uploaded images in AdPilot. Verify the generated footage before publishing. |
| Local light study | Render a procedural camera flight through light trails. The prompt controls colors, speed, roll, strand count and variation. This mode does not synthesize arbitrary subjects. |

A cinematic brief starts in the local mode. The canvas and poster use the local lighting preview even when a MiniMax mode is selected. Only the exported video contains provider footage. The cinematic compositor uses its own title animation and cross-scene camera timing. Switch to Studio animation to use the original scene transitions.

For MiniMax, use a 4–15 second timeline. The server sends the visual prompt and format, never uploaded screenshots, soundtracks or the rest of the draft. H3 produces silent 768P footage. The 4:5 format uses a center crop from 3:4. AdPilot scales to the chosen export size and adds only an attached soundtrack. A 1080p export does not increase the source detail.

Generation uses [MiniMax Video v2](https://platform.minimax.io/docs/api-reference/video-generation-v2-create) and its [task query API](https://platform.minimax.io/docs/api-reference/video-generation-v2-query). Closing Export stops polling while a submitted job may continue to incur charges. Reopen Export in the same tab to reuse the most recent ticket for the same prompt and format, or discard it to request another take. Tickets live on one server for up to two hours and expire on restart. Signed media links may expire sooner. Backups preserve the prompt and mode, without the paid clip or ticket. Save the MP4 to keep a particular take.

The server accepts MP4 downloads up to 100 MB over HTTPS from MiniMax media hosts. For a different verified provider CDN, set `MINIMAX_MEDIA_HOST` to its exact hostname. Missing credentials and failed jobs return an error. They never replace paid footage with a local export.

## Editor controls

| Control | Purpose |
| --- | --- |
| Storyboard | Drag scenes to reorder them or use the menu to move, duplicate, or remove a scene. |
| Timeline | Scrub the ruler and use the scissors to split a scene at the nearest whole second. |
| Waveform | Open music controls and adjust the volume for export. The speaker icon mutes preview playback only. |
| Full bleed | Put a photo behind the copy. Choose dark or light text and check the crop for each placement. |
| Sun and moon | Change the workspace theme independently of the artwork. |
| Ctrl or Command + Z | Undo recent changes. Add Shift to redo. |
| Projects | Search browser drafts and open the Aura Pro or Orbit example campaign. |

## Drafts, exports and feedback

Drafts are stored in IndexedDB. Choose **Projects → Back up or restore a project** to download a portable JSON file. It contains the brief, copy, reference notes, images and music. Restoring creates a separate draft. Review receipts stay in the original browser.

| Output | Supported settings |
| --- | --- |
| Video | H.264 MP4, 30 fps, 720p or 1080p short edge, optional AAC audio |
| Poster | PNG with a 1080 px short edge |
| Aspect ratio | 16:9, 9:16, 1:1 or 4:5 |
| Editing | Up to 12 scenes and 90 seconds, with whole-second timing |
| Assets | Up to six optimized images including a logo, plus one MP3 or WAV under 2 MB |

The server records a rating, category, and explanation for each rated export. Run `npm run --silent feedback:report` against the same private data directory to see per-format scores, recurring issues and written feedback. Keep that report private.

## Optional services

Copy [the configuration template](.env.example) to `.env` and run `node --env-file=.env server.js` to use local settings. Keep credentials in the host environment.

| Setting | Purpose |
| --- | --- |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Enable opt-in planning and targeted copy edits. The default model is `gpt-4.1-mini`. Provider calls can incur charges. |
| `BRAVE_SEARCH_API_KEY` | Search recent indexed web pages, including source filters for Instagram, Pinterest, TikTok and Meta. Availability and dates depend on the search index. |
| `YOUTUBE_API_KEY` | Discover public videos from the last 30 days through YouTube Data API v3. |
| `ADPILOT_ACCESS_TOKEN` | Gate the editor and APIs using HTTP Basic authentication with username `studio`. Use HTTPS and at least 24 random characters in production. |
| `ADPILOT_DATA_DIR` | Persistent SQLite directory for export identifiers and feedback. Defaults to `var/adpilot`. |

Search is user-initiated. The search provider receives the query. The AI variant planner also sends saved design notes when explicitly selected. OpenAI receives the submitted brief or selected copy when AI mode is chosen. Website URLs are references. Upload actual screenshots for a product demonstration.

## Verify the build

```sh
npm test
CHROME_PATH=/usr/bin/google-chrome npm run test:browser
```

The browser check runs against a temporary local server, generates screenshots, exercises the editor, and inspects downloaded media with ffprobe. [GitHub Actions](https://github.com/KarmSorathiya378/Adpilot/actions) runs the checks on pushes and pull requests. Open a successful run and download **studio-previews** within seven days for desktop and mobile screenshots, an Aura Pro poster and a 20-second sample MP4.

Read the [product requirements](docs/PRD.md) and [private beta launch guide](docs/LAUNCH.md) for deployment checks and remaining release work.

## Release scope

The initial build targets an invite-only beta. Drafts live in the current browser. The server renders videos and posters and stores version-specific ratings. The built-in campaign planner works without an external AI account. Optional OpenAI, Brave Search, and YouTube integrations require server-side credentials.

The product roadmap includes individual accounts, durable project storage, isolated website capture, usage limits, and billing. Production use requires an access-controlled deployment and review of product claims and asset rights.
