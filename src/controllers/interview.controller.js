import * as interviewService from '../services/interview.service.js';
import { transcribeAudio } from '../services/assemblyai.service.js';
import { streamAudio } from '../services/elevenlabs.service.js';

const speechRequests = new Map();

export const startInterview = async (req, res, next) => {
    try {
        const { role, resumeText, totalQuestions, voiceGender } = req.body;

        if (!role) {
            return res.status(400).json({ success: false, message: 'Please select a role for the interview.' });
        }
        if (!resumeText) {
            return res.status(400).json({ success: false, message: 'Please upload your resume first.' });
        }

        const result = await interviewService.startInterview(
            req.user._id,
            role,
            resumeText,
            req.user.name,
            totalQuestions || 5,
            voiceGender === 'male' ? 'male' : 'female'
        );

        return res.status(201).json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

export const submitTextAnswer = async (req, res, next) => {
    try {
        const { answer } = req.body;

        if (!answer || answer.trim() === '') {
            return res.status(400).json({ success: false, message: 'Please provide an answer.' });
        }

        const result = await interviewService.submitAnswer(
            req.params.id,
            req.user._id,
            answer
        );

        return res.json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

export const submitVoiceAnswer = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No audio file received.' });
        }

        const transcribedText = await transcribeAudio(
            req.file.buffer,
            req.file.originalname || 'answer.webm'
        );

        const result = await interviewService.submitAnswer(
            req.params.id,
            req.user._id,
            transcribedText
        );

        return res.json({
            success: true,
            data: {
                ...result,
                transcribedText,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const submitCode = async (req, res, next) => {
    try {
        const { code, language } = req.body;

        if (!code || code.trim() === '') {
            return res.status(400).json({ success: false, message: 'Please write some code before submitting.' });
        }

        const evaluation = await interviewService.submitCode(
            req.params.id,
            req.user._id,
            code,
            language || 'javascript'
        );

        return res.json({ success: true, data: evaluation });
    } catch (error) {
        next(error);
    }
};

export const endInterview = async (req, res, next) => {
    try {
        const result = await interviewService.endInterview(
            req.params.id,
            req.user._id
        );

        return res.json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

export const abandonInterview = async (req, res, next) => {
    try {
        const result = await interviewService.abandonInterview(req.params.id, req.user._id);
        return res.json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

export const getInterview = async (req, res, next) => {
    try {
        const interview = await interviewService.getInterviewById(
            req.params.id,
            req.user._id
        );

        return res.json({ success: true, data: interview });
    } catch (error) {
        next(error);
    }
};

export const transcribeOnly = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'No audio file received.' });
        }

        const text = await transcribeAudio(
            req.file.buffer,
            req.file.originalname || 'answer.webm'
        );

        return res.json({ success: true, data: { text } });
    } catch (error) {
        next(error);
    }
};

export const speakText = async (req, res, next) => {
    try {
        const { text, voiceGender } = req.body;

        if (typeof text !== 'string' || !text.trim() || text.length > 2000) {
            return res.status(400).json({ success: false, message: 'Speech text must be between 1 and 2000 characters.' });
        }

        const userId = String(req.user._id);
        const now = Date.now();
        const recent = (speechRequests.get(userId) || []).filter((time) => now - time < 60_000);
        if (recent.length >= 10) return res.status(429).json({ success: false, message: 'Please wait before generating more speech.' });
        recent.push(now);
        speechRequests.set(userId, recent);

        const voiceId = voiceGender === 'male'
            ? process.env.ELEVENLABS_MALE_VOICE_ID
            : process.env.ELEVENLABS_FEMALE_VOICE_ID;
        await streamAudio(text, res, voiceId);
    } catch (error) {
        next(error);
    }
};

export const scheduleInterview = async (req, res, next) => {
    try {
        const { role, resumeText, scheduledAt, timezone, interviewType, duration } = req.body;
        const interview = await interviewService.scheduleInterview(req.user._id, {
            role,
            resumeText,
            scheduledAt,
            timezone,
            interviewType,
            duration,
        });

        return res.status(201).json({ success: true, data: interview });
    } catch (error) {
        next(error);
    }
};

export const rescheduleInterview = async (req, res, next) => {
    try {
        const { newScheduledAt, timezone } = req.body;
        const interview = await interviewService.rescheduleInterview(req.params.id, req.user._id, {
            newScheduledAt,
            timezone,
        });

        return res.json({ success: true, data: interview });
    } catch (error) {
        next(error);
    }
};

export const cancelInterview = async (req, res, next) => {
    try {
        const { cancellationReason } = req.body;
        const interview = await interviewService.cancelInterview(req.params.id, req.user._id, {
            cancellationReason,
        });

        return res.json({ success: true, data: interview });
    } catch (error) {
        next(error);
    }
};

export const getEmailLogs = async (req, res, next) => {
    try {
        const EmailNotification = (await import('../models/EmailNotification.model.js')).default;
        const logs = await EmailNotification.find({
            interviewId: req.params.id,
            candidateId: req.user._id,
        }).sort({ createdAt: -1 });

        return res.json({ success: true, data: logs });
    } catch (error) {
        next(error);
    }
};
