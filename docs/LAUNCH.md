# Invite-only beta launch

Use one instance behind HTTPS with a private data volume. The landing page is at `/welcome` and the editor is at `/`. The deployment has a shared invite login. The browser holds project drafts.

## Deployment

1. Build the image on a Docker host with at least two CPU cores. Measure memory and render latency using representative projects.
2. Set a unique random `ADPILOT_ACCESS_TOKEN` of at least 24 characters in a private environment file outside the checkout. Use `openssl rand -hex 32` to generate one. Add optional API keys only if you intend to pay for provider calls.
3. Start the container with a persistent volume.

```sh
docker build -t adpilot:0.2.0 .
docker volume create adpilot-data
docker run -d --name adpilot --restart unless-stopped \
  --env-file /path/to/private.env \
  -e NODE_ENV=production -e HOST=0.0.0.0 -e PORT=3000 \
  -e ADPILOT_DATA_DIR=/var/lib/adpilot \
  -p 127.0.0.1:3000:3000 -v adpilot-data:/var/lib/adpilot adpilot:0.2.0
```

4. Proxy HTTPS requests to port 3000. Allow 7 MB request bodies and at least five minutes for an export response. Preserve Basic authentication and the export response headers. Use `GET /api/health` for liveness.
5. Sign in with username `studio` and the private token. Verify the studio rejects unauthenticated requests and check that the public landing page still loads.
6. Back up the SQLite directory. Keep written feedback and review reports private. Use `docker exec adpilot node scripts/feedback-report.js` to inspect ratings.

## Acceptance checks

- Play the example. Test both themes, narrow screens, and browser reloads. Check the selected shot after a split, reorder, duration edit, undo and redo.
- Generate a campaign from a short brief. Review the assumptions and verify authentic screenshots, music, and saved references survive a project backup and restore.
- Check framing in landscape, portrait, square, and 4:5. Export both PNG and MP4. Inspect typography, duration and audio. The server processes one render at a time.
- Rate each export, restart the service, and inspect the operator report. Test the revision shortcut from a low rating.
- Test configured providers with approved inputs and verify spend and quota behavior. Public social coverage depends on search visibility.
- Verify real product claims, usage rights, accessibility, and support procedures with invited testers.

Review [the public launch gates](PRD.md) before enabling open registration or payments.
