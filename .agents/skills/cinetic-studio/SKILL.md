---
name: cinetic-studio
description: Direct and verify an AdPilot product launch, feature film or screenshot-led edit with Cinetic. Use for Cinetic briefs, motion direction, pacing review, and launch film revisions.
license: MIT
---

# Direct a product film in AdPilot

This is the AdPilot adaptation of [Cinetic Studio](https://github.com/Leonxlnx/cinetic/tree/3f7836b6b7b49f09c4b9768d8930b1ca8004164b/skills/cinetic-studio). See the [source and license](../../../vendor/cinetic/README.md). Work from the repository root. Keep private customer media and output outside tracked files.

## Plan the handoff

1. Identify the viewer, product, verifiable benefit, destination, aspect, duration and audio permission. Use the actual website or product capture. Never make up a control, click, account, metric or result. For missing product evidence, request a capture or keep that part typographic.
2. Find the shortest supported promise. Think of an opening on a useful detail, an opening on the outcome, and an opening on the name. Choose the most specific one. For an app, make the interface readable at phone width during at least one shot.
3. Use the Studio planner in `public/campaign.js`. Include “Cinetic Studio” and pacing instructions in creative notes. Inspect the resulting headline, benefit and CTA for repetition. Set `assetId` on the appropriate product and orbit shots, and on the poster. Keep the product image intact. Check the actual destination and availability separately.
4. Keep the name, proof and payoff visually connected. Plan the handoff between the last readable outgoing frame, an intermediate composition, and the first readable destination. Use `bands` where real regions of the two pictures can be exchanged. Prefer a cut for unrelated subjects. Use the brief's duration, preserve silence when requested, and allow a quiet closing read.

## Render inside AdPilot

Use `validateProject`, `validatePoster` and `qualityChecks`. Verify the editable draft through `encodeBackup` and `decodeBackup`. Compare the restored video and poster export manifests to their originals. Sample `composition` across the most demanding join before encoding. Use `exportManifest` and the server routes `/api/export` and `/api/export/poster`. Preserve the response bytes. Keep custom directions in the planner or shared composition so exports can be rebuilt.

## Review the actual export

Run `npm run review:pace -- movie.mp4 --tail 1.2 --out pace.json` with a fresh report path. Use a shorter tail on short cuts. Inspect the suggested quiet and busy passages, the first two seconds, every transition and the final hold. Review without sound. Confirm the opening identifies the product, each line survives phone size, and the CTA settles. A high pixel-change count alone cannot establish clarity. Check streams, dimensions, decoded frame count, cadence and duration with ffprobe. Record source images, limitations, and whether any external provider actually ran. Deliver the MP4 and a restorable draft.
