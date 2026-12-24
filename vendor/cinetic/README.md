# Cinetic Studio in AdPilot

Source: [Leonxlnx/cinetic](https://github.com/Leonxlnx/cinetic/tree/3f7836b6b7b49f09c4b9768d8930b1ca8004164b/skills/cinetic-studio), revision `3f7836b6b7b49f09c4b9768d8930b1ca8004164b` (MIT, see LICENSE).

- `tempo.py` is the upstream pacing analyzer. `study.py` contains only its metadata, frame reading and nearest-timestamp dependencies from the same revision.
- `public/cinetic.js` adapts the staggered strip exchange in `scripts/fx.py` to SVG clips and translates the launch and typography guidance into editable production decisions.
- The repository skill in `.agents/skills/cinetic-studio` adapts the directing workflow for this app. AdPilot uses the local director rules without requiring a coding agent.

The optional review command requires Python 3, NumPy, ffmpeg and ffprobe. It processes local movies only. The server does not run Python or load code from GitHub. No showcase footage, recordings or sound library are bundled.
