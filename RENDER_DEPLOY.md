# Render deployment

Create a **Blueprint** from this repository and select the `feature/render-deployment` branch. The root `render.yaml` configures a free Node web service with `npm ci`, `npm start`, and a health check at `/api/health`.

Render prompts for these values when the Blueprint is first created:

| Variable | Value |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string, including the database name. Allow the Render service to reach Atlas. |
| `GEMINI_API_KEY` | Google Gemini API key. |
| `ELEVENLABS_API_KEY` | ElevenLabs API key for voice and transcription. |
| `ELEVENLABS_MALE_VOICE_ID` | Male interviewer voice ID. |
| `ELEVENLABS_FEMALE_VOICE_ID` | Female interviewer voice ID. |
| `CLIENT_URL` | Exact Cloudflare frontend origin, for example `https://example.pages.dev` (no path or trailing slash). |

The Blueprint sets `NODE_ENV=production`, `NODE_VERSION=24.22.1`, and `JWT_EXPIRES_IN=7d`; Render generates `JWT_SECRET`. Do not add `PORT`: Render provides it. Do not commit credentials or upload `.env` to GitHub.

Optional variables, added in **Environment** after creating the service:

| Variable | Value |
| --- | --- |
| `RESEND_API_KEY` | Resend API key; required for real email notifications. |
| `EMAIL_FROM` | Verified sender such as `Interviews <interviews@your-domain.com>`. |
| `APP_URL` | Public Cloudflare frontend origin used in email links. |
| `GEMINI_MODEL_ID` | Override the model configured in `src/config/gemini.config.js`. |
| `ELEVENLABS_VOICE_ID` | Fallback voice ID if a selected gender ID is unavailable. |
| `ELEVENLABS_MODEL_ID` | Override the default `eleven_flash_v2_5` model. |
| `ELEVENLABS_STT_MODEL_ID` | Override the default `scribe_v3` transcription model. |

After Render reports **Live**, open `https://<service>.onrender.com/api/health`; it should respond with JSON containing `"status":"OK"`. In Cloudflare frontend build variables, set `VITE_API_URL=https://<service>.onrender.com/api` and redeploy the frontend. A `localhost` API URL cannot serve a public Cloudflare deployment.

Free Render services sleep when idle, so the in-process email reminder scheduler is not reliable for time-sensitive reminders on the free plan. Use an always-on service or a separate scheduled job for those reminders.
