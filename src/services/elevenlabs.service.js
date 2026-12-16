const BASE_URL = 'https://api.elevenlabs.io/v1/text-to-speech';
const OUTPUT_FORMAT = 'mp3_44100_128';
const MAX_TEXT_LENGTH = 2000;
const CACHE_LIMIT = 100;
const audioCache = new Map();
const pendingAudio = new Map();

function getConfiguration() {
    const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
    const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim();
    if (!apiKey || !voiceId) throw new Error('Voice service is not configured.');
    return { apiKey, voiceId, modelId: process.env.ELEVENLABS_MODEL_ID?.trim() || 'eleven_flash_v2_5' };
}

function validateText(text) {
    if (typeof text !== 'string' || !text.trim() || text.length > MAX_TEXT_LENGTH) {
        throw new Error('Speech text must be between 1 and 2000 characters.');
    }
    return text.trim();
}

async function requestAudio(text, config) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
        const response = await fetch(`${BASE_URL}/${encodeURIComponent(config.voiceId)}?output_format=${OUTPUT_FORMAT}`, {
            method: 'POST',
            signal: controller.signal,
            headers: { 'Content-Type': 'application/json', 'xi-api-key': config.apiKey },
            body: JSON.stringify({
                text,
                model_id: config.modelId,
                language_code: 'en',
                voice_settings: {
                    // Keep the interviewer calm and easy to follow.
                    speed: 0.72,
                    stability: 0.65,
                    similarity_boost: 0.8,
                    style: 0,
                    use_speaker_boost: true,
                },
            }),
        });
        if (!response.ok) {
            if (response.status === 401 || response.status === 403) throw new Error('Voice service credentials are invalid.');
            if (response.status === 429) throw new Error('Voice service quota has been reached.');
            throw new Error(`Voice service returned ${response.status}.`);
        }
        return Buffer.from(await response.arrayBuffer());
    } finally {
        clearTimeout(timeout);
    }
}

async function getAudio(text) {
    const speechText = validateText(text);
    const config = getConfiguration();
    const key = `${config.voiceId}:${config.modelId}:${speechText}`;
    if (audioCache.has(key)) return audioCache.get(key);
    if (pendingAudio.has(key)) return pendingAudio.get(key);
    const pending = requestAudio(speechText, config).then((audio) => {
        audioCache.set(key, audio);
        if (audioCache.size > CACHE_LIMIT) audioCache.delete(audioCache.keys().next().value);
        return audio;
    }).finally(() => pendingAudio.delete(key));
    pendingAudio.set(key, pending);
    return pending;
}

export async function generateAudio(text) {
    return (await getAudio(text)).toString('base64');
}

export async function streamAudio(text, res) {
    const audio = await getAudio(text);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Length', audio.length);
    res.send(audio);
}
