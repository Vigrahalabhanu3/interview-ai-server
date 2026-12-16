import Interview from '../models/Interview.model.js';

export const getUserHistory = async (userId, page = 1, limit = 10, search = '', status = 'all') => {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 10));
    const filter = { userId };
    const query = String(search).trim().slice(0, 100);
    if (query) {
        filter.role = { $regex: query.replace(/[^a-zA-Z0-9 ]/g, '\$&'), $options: 'i' };
    }
    if (status === 'completed') filter.status = 'completed';
    if (status === 'in_progress') filter.status = { $ne: 'completed' };

    const [entries, totalEntries, totalAll, completedAll, scored] = await Promise.all([
        Interview.find(filter).sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit)
            .limit(safeLimit).select('role status overallScore totalQuestions createdAt scheduledAt timezone duration interviewType'),
        Interview.countDocuments(filter),
        Interview.countDocuments({ userId }),
        Interview.countDocuments({ userId, status: 'completed' }),
        Interview.aggregate([
            { $match: { userId, status: 'completed', overallScore: { $type: 'number' } } },
            { $group: { _id: null, average: { $avg: '$overallScore' } } },
        ]),
    ]);

    return {
        entries,
        totalEntries,
        totalPages: Math.max(1, Math.ceil(totalEntries / safeLimit)),
        currentPage: safePage,
        summary: { total: totalAll, completed: completedAll, averageScore: Math.round(scored[0]?.average || 0) },
    };
};

export const getHistoryEntry = async (entryId, userId) => {
    const entry = await Interview.findOne({ _id: entryId, userId }).select('-__v');
    if (!entry) throw new Error('Interview not found');
    return entry;
};

export const deleteHistoryEntry = async (entryId, userId) => {
    const entry = await Interview.findOneAndDelete({ _id: entryId, userId });
    if (!entry) throw new Error('Interview not found');
    return entry;
};

export const clearUserHistory = async (userId) => {
    const result = await Interview.deleteMany({ userId });
    return { deletedCount: result.deletedCount };
};
