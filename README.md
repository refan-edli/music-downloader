# Music Downloader

A static, browser-based tool for converting audio files the user owns or is explicitly permitted to convert into car-compatible MP3 files.

## Features
- Paste many track titles, one per line. Duplicate titles are removed.
- Match titles to local audio files selected from the device.
- Each track has its own **Download MP3** action; conversion starts only when that action is clicked.
- MP3 output: 44.1 kHz, stereo, 192 or 320 kbps.
- Download each converted track or bundle completed tracks into a ZIP.
- Audio conversion and ZIP creation happen in the browser. Selected audio files are not uploaded to a backend server.
- Each track displays a YouTube search link generated from its title. It opens YouTube search results; it is not a direct audio download URL.\n- After the user pauses typing, the page automatically searches Wikimedia Commons for exact-title audio files with recognized CC BY, CC BY-SA, CC0, or public-domain metadata.
- Each matching source includes a link to its source/licence page; the track is fetched and converted only after its own download button is clicked.
- Commons is a limited catalogue. Commercial songs may not be available; YouTube links are search links only. The app does not rip YouTube/TikTok or bypass platform restrictions.

## Publish for free with GitHub Pages
1. Open repository **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then save.
4. Wait for GitHub Pages to publish the site. The expected URL is `https://refan-edli.github.io/music-downloader/`.

GitHub Pages serves the static website; no Render service, backend URL, credit card, or paid hosting plan is needed for the browser-based workflow.

## Browser conversion notes
- The browser must support decoding the selected audio format. MP3, WAV, and common AAC/M4A files are generally supported; FLAC/OGG support varies by browser and device.
- The current safety limits are 40 MB and 15 minutes per source file to reduce memory pressure on phones.
- Initial use loads the LAME MP3 encoder and JSZip libraries from jsDelivr. Internet access is needed to load these libraries.
- iPhone memory and processing limits may make long or large files slower. If a format cannot be decoded by the browser, use a supported audio format.
- The encoder and ZIP library are open-source browser libraries; the hosting and conversion workflow does not require a paid service.

## Permissions
Check the source page and its licence/attribution requirements before use. Automated filtering relies on the metadata provided by Wikimedia Commons and cannot independently verify the uploader's rights. Only download and use audio you are permitted to use. No YouTube/TikTok ripping, DRM bypass, or access-control circumvention is implemented.
