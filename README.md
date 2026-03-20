# yt-dlp Segment Extractor

A small Chrome extension for YouTube that helps you generate a `yt-dlp` command to download a specific segment of a video.

## What it does

- Adds a button to the YouTube player
- Lets you set a start time and an end time
- Generates a ready-to-copy `yt-dlp` command
- Uses the current video quality as the preferred download ceiling

## How to use

1. Open a YouTube video.
2. Click the extension button in the player controls.
3. Set the **Start** and **End** times.
4. Click **Copy command**.
5. Paste the command into your terminal and run it.

## Time format

You can enter times as:

- `hh:mm:ss`
- `mm:ss`
- seconds, like `90` or `90.5`

## Features

The generated command includes:

- `--download-sections`
- `--no-playlist`
- `--merge-output-format mp4`
- metadata embedding
- chapter embedding
- thumbnail embedding
- subtitle embedding

## Installation

### Load unpacked extension

1. Open Chrome and go to `chrome://extensions/`
2. Turn on **Developer mode**
3. Click **Load unpacked**
4. Select the extension folder

## Files

- `manifest.json` — extension manifest
- `content.js` — injects the button and segment UI
- `icons/` — extension icons

## Notes

- This extension only runs on YouTube pages.
- It does not download videos itself. It only generates the command.
- You need `yt-dlp` installed on your system for the command to work.