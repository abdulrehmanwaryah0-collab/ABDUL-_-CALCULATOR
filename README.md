# ABDUL — 3D Voice Calculator

A premium-looking responsive calculator with a 3D-style interface, colourful interactive keys, voice input, spoken answers, calculation history, and an Express backend.

## Requirements
- Node.js 18 or newer
- Chrome or Microsoft Edge recommended for voice recognition
- Internet connection for the Google Fonts stylesheet (calculator itself works without it)

## Run on Windows (VS Code terminal / PowerShell)
1. Extract the ZIP.
2. Open the extracted `ABDUL-3D-Voice-Calculator` folder in VS Code.
3. Open Terminal → New Terminal.
4. Run:

```bash
npm install
npm run dev
```

5. Open **http://localhost:5173** in Chrome or Edge.

The frontend runs on port 5173 and sends calculation requests to the backend at port 5000 through Vite's dev proxy only if configured. For local development, use the included proxy configuration below, or run frontend and backend separately.

## Run frontend + backend separately
Terminal 1:
```bash
npm run server
```
Terminal 2:
```bash
npm run client
```

## Voice example
Click **TALK TO ABDUL**, allow microphone access, and say:
- “sixty times three”
- “twenty five plus fifteen”
- “one hundred divided by four”

The browser speech-recognition API is used for voice input; speech synthesis reads the answer aloud. Voice input support varies by browser and may require an internet connection.

## Production build
```bash
npm run build
```

## GitHub upload
```bash
git init
git add .
git commit -m "Create ABDUL 3D voice calculator"
git branch -M main
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git push -u origin main
```
