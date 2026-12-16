# AI-Mock-Interview-server

## Local development

Install dependencies with `npm install`, copy `.env.example` to `.env`, configure MongoDB, and run `npm run dev`. The API listens on port 5005 by default.

Interviewer audio uses ElevenLabs on the server. Set `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` in `.env`. `ELEVENLABS_MODEL_ID` defaults to `eleven_flash_v2_5`. A configured voice receives English text with speed 0.85, stability 0.65, similarity boost 0.8, style 0, and speaker boost enabled. Responses use MP3. The browser uses its speech synthesis engine if generated audio is unavailable. The authenticated `/api/interview/:id/speak` route limits text to 2,000 characters and 10 requests per minute per user. Audio is cached in memory for repeated text until the process restarts. Gemini and AssemblyAI still require their own keys for interview questions, evaluation, and candidate transcription.
