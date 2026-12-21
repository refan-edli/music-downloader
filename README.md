# Music Downloader

A static web frontend plus a Node.js/FFmpeg API for converting audio that the user owns or is explicitly permitted to download and convert.

## Features
- Paste many track titles, one per line. Duplicate titles are removed.
- Match each title with a local audio/video source file.
- Convert only after the corresponding **Download MP3** button is clicked.
- Output: MP3, 44.1 kHz, stereo, 192 or 320 kbps.
- Download converted files individually or as a ZIP archive.
- Source search opens a search page only. It does not extract streams or bypass platform restrictions.

Only upload audio you own or are explicitly allowed to convert and download.

## Publish the frontend on GitHub Pages
In repository **Settings → Pages**, choose **Deploy from a branch**, select branch **main** and folder **/(root)**, then save. GitHub Pages serves the static files; it cannot run the Node.js API or FFmpeg.

## Deploy the backend
The backend requires Node.js 20+ and FFmpeg. The included Dockerfile installs FFmpeg. The Render Blueprint file is a deployment starting point.

1. Create a new Blueprint or Docker Web Service on a hosting provider from this repository.
2. Deploy with the included Dockerfile.
3. Verify that `/api/health` returns `{"ok":true,"service":"music-downloader"}`.
4. Copy the service base URL into **Alamat backend** on the website and press **Simpan**.
5. If the host requires an origin allowlist, set `FRONTEND_ORIGIN` to the exact GitHub Pages origin.

A hosting provider account and deployment authorization are required. This repository cannot create an external hosting account or deploy a service into it automatically.

## Local backend test
Requirements: Node.js 20+ and FFmpeg available on PATH.

```sh
npm install
npm start
```

Check `http://localhost:3000/api/health`. Serve the repository root with a static file server, open the page, set backend URL to `http://localhost:3000`, and save.

## Limits
- Maximum upload size: 200 MB per file.
- Converted files are held temporarily in backend memory storage and expire after six hours. A host restart may clear them.
- GitHub Pages serves only the frontend.
- No YouTube/TikTok ripping, DRM bypass, or access-control circumvention is implemented.
