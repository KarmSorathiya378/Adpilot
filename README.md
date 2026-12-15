# AdPilot

**AdPilot turns a short product brief into an editable video ad and a matching social poster.** Start with a sentence, review the creative direction, and decide which images, music, and claims belong in the campaign.

**Repository status**  ·  The studio source is being transferred. This branch currently contains the design and editing modules. The runnable studio, rendering server, and sample media are pending.

## Campaign workflow

1. Choose **New**. Describe the product, its audience, and the action viewers should take. Add an exact length and aspect ratio if you know the placement.
2. Review the proposed storyboard in **Direction**. Check assumptions and edit one scene at a time. A separate campaign variant preserves the original.
3. Use **Assets** to add genuine product screenshots, photos, and logos. Use **Audio** to attach a track you can publish.
4. Open **Inspire** to save public ad references. Write original notes on pacing, composition, or typography. Reference media stays at its source.
5. Scrub the timeline, review **Checks**, and export an MP4. Open **Poster** to revise and export a PNG.
6. Review the specific export with a score, category, and reason. Low ratings can lead directly to a revision request.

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

## Release scope

The initial build targets an invite-only beta. Drafts live in the current browser. The server renders videos and posters and stores version-specific ratings. The built-in campaign planner works without an external AI account. Optional OpenAI, Brave Search, and YouTube integrations require server-side credentials.

The product roadmap includes individual accounts, durable project storage, isolated website capture, usage limits, and billing. Production use requires an access-controlled deployment and review of product claims and asset rights.
