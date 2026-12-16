import fs from 'fs';
import path from 'path';
import os from 'os';

const ELEVENLABS_STT_URL = 'https://api.elevenlabs.io/v1/speech-to-text';

export const transcribeAudio = async (audioBuffer, originalName) => {
    const extension = path.extname(originalName) || '.webm';
    const tempPath = path.join(os.tmpdir(), `interview-audio-${Date.now()}${extension}`);

    try {
        fs.writeFileSync(tempPath, audioBuffer);

        const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
        if (!apiKey) throw new Error('ElevenLabs API key is not configured.');

        const form = new FormData();
        form.append('file', new Blob([fs.readFileSync(tempPath)]), path.basename(tempPath));
        form.append('model_id', process.env.ELEVENLABS_STT_MODEL_ID?.trim() || 'scribe_v3');

        const response = await fetch(ELEVENLABS_STT_URL, {
            method: 'POST',
            headers: { 'xi-api-key': apiKey },
            body: form,
        });

        if (!response.ok) {
            const detail = await response.text().catch(() => '');
            throw new Error(`ElevenLabs transcription failed (${response.status}): ${detail.slice(0, 200)}`);
        }

        const transcript = await response.json();

        return transcript.text || '[No speech detected in the recording]';
    } catch (error) {
        console.error('ElevenLabs Transcription Error:', error.message);
        throw new Error('Speech-to-text service is currently unavailable.');
    } finally {
        try {
            if (fs.existsSync(tempPath)) {
                fs.unlinkSync(tempPath);
            }
        } catch (cleanupError) {
            console.error('Temp file cleanup error:', cleanupError.message);
        }
    }
};
