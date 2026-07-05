# Ghost AI — Invisible Desktop AI Overlay

An Electron-based AI assistant that floats above all windows while being **completely invisible** to screen capture, screen recording, and screen sharing software.

## How It Works

- **Electron window** with `setContentProtection(true)` — the OS-level API that makes the window invisible to all capture software (OBS, Zoom, Teams, Discord, browser screen share, etc.)
- **Always on top** at the `screen-saver` level — stays above all other windows including fullscreen apps
- **Not in taskbar** — completely stealth
- **Global hotkeys** — toggle visibility from anywhere

## Features

- **AI Chat** — Ask anything, powered by Google Gemini
- **Screen Capture** — Capture any region of your screen, automatically hides the overlay before capturing
- **OCR** — Select any screen region and extract all text instantly. Auto-copies to clipboard.
- **Image Analysis** — Paste images (Ctrl+V) or attach files for AI analysis
- **Clipboard Integration** — Extracted text auto-copies to clipboard
- **Opacity Control** — Make the overlay semi-transparent
- **Content Protection Toggle** — Turn invisibility on/off as needed

## Shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+Shift+Space` | Toggle overlay visibility |
| `Ctrl+Shift+H` | Quick screen capture |
| `Ctrl+Shift+O` | Quick OCR capture |
| `Ctrl+V` | Paste image from clipboard |
| `Enter` | Send message |
| `Shift+Enter` | New line |

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Add your Gemini API key to `.env.local`:

   ```text
   GEMINI_API_KEY=your_key_here
   ```

3. Run the app:

   ```bash
   npm run dev
   ```

## Build Portable Executable

```bash
npm run package
```

This creates a portable `.exe` in the `dist/` folder — no installation needed.

## Tech Stack

- **Electron** — Desktop shell with content protection
- **React 19** + **TypeScript** — UI
- **Tailwind CSS 4** — Styling
- **Google Gemini API** — AI engine
- **Vite** — Build tool
- **react-image-crop** — Screen region selection
