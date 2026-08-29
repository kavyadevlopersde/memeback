# Remix Memezy - AI Meme Generator

A viral AI meme creation suite featuring Gemini AI vision analysis, Desi Hinglish & Hindi comedy punchlines, sticker overlays, dynamic canvas rendering, and FastAPI/Express backend support.

---

## 🚀 How to Run Locally in VS Code

### Prerequisites
- [Node.js](https://nodejs.org/) (version 18 or higher recommended)
- [npm](https://www.npmjs.com/) or [pnpm](https://pnpm.io/)
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)

---

### Step-by-Step Setup

1. **Extract and Open the Project**:
   - Extract the downloaded ZIP archive.
   - Open the extracted folder in **Visual Studio Code** (`File` > `Open Folder...`).

2. **Install Dependencies**:
   Open a terminal in VS Code (`Ctrl + \`` or `Terminal` > `New Terminal`) and run:
   ```bash
   npm install
   ```

3. **Configure Environment Variables**:
   Create a `.env` file in the root directory (copy from `.env.example` if available):
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   PORT=3000
   ```

4. **Start the Development Server**:
   ```bash
   npm run dev
   ```

5. **Open in Browser**:
   Navigate to:
   ```
   http://localhost:3000
   ```

---

## 🛠️ Project Structure

- `server.ts` - Express backend proxy with Google GenAI integration and dynamic humor engine
- `src/`
  - `App.tsx` - Main application container and meme editor workflow
  - `components/`
    - `ImageUploader.tsx` - File upload, camera selfie capture, and preset templates
    - `GenerationControls.tsx` - Language selector (Mixed, Hinglish, Hindi, English), humor styles & roast prompts
    - `CaptionChoices.tsx` - Interactive AI-generated viral caption cards & live selection
    - `MemePreview.tsx` - Interactive HTML5 canvas meme editor, typography & sticker controls
    - `ActionButtons.tsx` - Download, clipboard copy, share, and save actions
    - `MemeGallery.tsx` - Saved meme history with local persistence
    - `BackendIntegrationModal.tsx` - Python FastAPI & external backend tester
  - `data/templates.ts` - Classic and Desi meme templates & humor tone presets
  - `utils/canvasRenderer.ts` - High-resolution canvas drawing with Devanagari text wrapping & outlines
  - `types.ts` - TypeScript data models and configurations

---

## 📦 Production Build

To build the application for production:
```bash
npm run build
npm start
```

## Vercel deployment

This project keeps the existing React/Vite + Express architecture. On Vercel, `api/[...path].ts` invokes the existing Express app as a serverless function, while Vercel serves the Vite `dist` output. Add the variables from `.env.example` to the Vercel project settings; never commit real API keys.

The current file-backed database is redirected to `/tmp/memezy-data` on Vercel because the deployment filesystem is not durable. For persistent users, memes, votes, and leaderboard data, replace `server/db.ts` with a hosted database before treating the deployment as production storage.



This is the Render backend package. Vite is intentionally not used here; the frontend is deployed separately.
