# AdPilot product requirements

Version 1.3 · Private beta

AdPilot is a creative workspace for product advertisements, launch films, software demonstrations, and social posters. The first users are SaaS founders, developers, marketers, and small agencies. One brief should produce an editable sequence and a coordinated poster without requiring a professional editing tool.

## Product advantage

Use authentic product visuals wherever accuracy matters. Keep creative decisions in structured project data so the user can replace one shot, improve the headline, or change the format while keeping their other edits. External models can help with reasoning or creative copy. The production engine remains independent of any one model.

## First release

| Workflow | Acceptance criteria |
| --- | --- |
| Interpret the brief | Accept a description or a website reference. Infer likely objective, starting duration, placement, and visual direction. Explicit fields override defaults. Ask users to verify assumptions and product claims. |
| Plan a campaign | Create an editable video storyboard, shot notes, and a coordinated poster. Show the planning source. Offer a separate variant without overwriting the original project. |
| Find references | On request, search recent web pages and YouTube videos through configured providers. Link to the original page, show dates where known, and allow manual bookmarks and original design notes. Preserve reference links without copying protected material. |
| Edit a scene | Adjust the headline, label, body, duration, layout, transition, and image. Show the result in the preview. Allow reordering, duplicating, splitting, and deleting scenes. Require at least one scene. |
| Revise | Target a single scene or the poster. Explain proposed changes before applying them. Allow undo and redo without deleting export receipts. Preserve custom edits when a brief changes. |
| Use real assets | Import screenshots, photos, and logos. Support one licensed MP3 or WAV track with adjustable volume and visible waveform. Keep preview mute independent from export volume. |
| Navigate and recover | Offer light and dark themes, reduced motion, project search, local persistence, and portable backups. Restore into a new project and exclude private export tokens. |
| Inspect and export | Scrub the timeline and flag missing assets, unsupported claims, and pacing problems. Output H.264 MP4 or PNG in 16:9, 9:16, 1:1, and 4:5. A failed export leaves the draft intact. |
| Collect feedback | Accept a rating from 1 to 5, category, and reason for a particular exported file. Record the export revision and format. Surface written feedback and recurring low-rated categories in a private report. Link low ratings to a revision request. |

## Creative system

The project stores a brief, palette, ordered scene manifests, poster, media, reference notes, and export receipts. Each scene has a stable ID and an integer duration. Start times derive from earlier scenes. Both the editor and server use shared composition code. The browser renders previews. Sharp rasterizes validated SVG frames and FFmpeg encodes the video and mixes the optional soundtrack.

The built-in planner handles launch, demo, and feature ads. An optional server-managed model returns structured creative copy. The interface must make paid calls opt-in. When a provider is unavailable, preserve the user's work and explain what happened. Never switch billing sources silently. Never request consumer account passwords, session cookies, or unofficial tokens.

## Quality and trust

- Keep brand colors separate from editor chrome. Check readability and image framing at the final output size.
- Use website links as references until a dedicated capture service is isolated. Never invent a screenshot of a real interface.
- Require permission to use source material. Treat references as inspiration. Store media licensing and provenance before supporting shared asset libraries.
- Treat model responses and imported data as untrusted inputs. Validate manifests, restrict rendering to defined layouts, and keep provider credentials out of the browser.
- Keep the server private during the pilot. The shared invite token provides no per-user project isolation.

## Roadmap and public launch gates

1. **Durable workspace.** Introduce individual accounts, tenant boundaries, server-backed projects, version history, deletion, user-level quotas, and a durable render queue. Define retention, recovery, and support processes.
2. **Website intelligence.** Isolate read-only browser sessions. Enforce public-network restrictions on every request and redirect. Bound capture time and size. Prevent unauthorized downloads and redact sensitive content. Record evidence for product claims.
3. **Model routing.** Add capability checks, encrypted key storage, key rotation, usage reporting, and explicit spending limits. Connect subscriptions only through official integrations with appropriate commercial permissions. Separate user-provided and managed billing.
4. **Production skills.** Version composition, typography, timing, research, and quality rules. Add tests, benchmarks, permissions, dependency lists, and rollback for each skill. Require approval for changes across multiple scenes.
5. **Reference intelligence.** Analyze authorized examples for pacing, typography, lighting, transitions, and audio alignment. Add periodic collection only with permission, source compliance, caching, attribution, and budget controls.
6. **Editorial depth.** Support screen recordings, voiceover, audio mixing, scene caching, visual defect detection, and additional frame rates and resolutions after measuring quality and render costs.
7. **Commercial release.** Validate billing, credits, rate limits, abuse prevention, data security, authenticated downloads, and provider contracts before taking payments or opening registration.

## Pilot measurements

Track time to first preview, successful render rate, time to export by format, revision count, and ratings by category where users consent. Inspect low-scoring examples with their written reasons. Use the pilot to set release thresholds before expanding access.
