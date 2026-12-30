
const pool = require('../config/db');
const fs = require('fs');
const path = require('path');

// ==========================================
// GET ALL REELS
// ==========================================

const getReels = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT r.id, r.user_id, r.video_url, r.caption, r.created_at,
                u.username, u.full_name, u.profile_image,
                (SELECT COUNT(*) FROM reel_likes rl
                 WHERE rl.reel_id = r.id)::int AS likes_count,
                EXISTS(
                    SELECT 1 FROM reel_likes rl
                    WHERE rl.reel_id = r.id AND rl.user_id = $1
                ) AS liked_by_user
             FROM reels r
             JOIN users u ON u.id = r.user_id
             ORDER BY r.created_at DESC
             LIMIT 100`,
            [req.user.id]
        );

        res.json({ reels: result.rows });
    } catch (error) {
        console.error('Get reels:', error);
        res.status(500).json({ message: 'Could not load reels.' });
    }
};

// ==========================================
// GET REELS FOR A PROFILE
// ==========================================

const getUserReels = async (req, res) => {
    try {
        const userId = req.params.userId;

        if (!/^\d+$/.test(userId)) {
            return res.status(400).json({ message: 'Invalid user.' });
        }

        const result = await pool.query(
            `SELECT r.id, r.user_id, r.video_url, r.caption, r.created_at,
                u.username, u.full_name, u.profile_image,
                (SELECT COUNT(*) FROM reel_likes rl
                 WHERE rl.reel_id = r.id)::int AS likes_count,
                EXISTS(
                    SELECT 1 FROM reel_likes rl
                    WHERE rl.reel_id = r.id AND rl.user_id = $2
                ) AS liked_by_user
             FROM reels r
             JOIN users u ON u.id = r.user_id
             WHERE r.user_id = $1
             ORDER BY r.created_at DESC`,
            [userId, req.user.id]
        );

        res.json({ reels: result.rows });
    } catch (error) {
        console.error('Get profile reels:', error);
        res.status(500).json({ message: 'Could not load profile reels.' });
    }
};

// ==========================================
// CREATE REEL
// ==========================================

const createReel = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'Choose a video to upload.' });
        }

        const caption = String(req.body.caption || '').trim().slice(0, 2200);
        const videoUrl = `/uploads/reels/${req.file.filename}`;

        const result = await pool.query(
            `INSERT INTO reels (user_id, video_url, caption)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [req.user.id, videoUrl, caption || null]
        );

        res.status(201).json({ reel: result.rows[0] });
    } catch (error) {
        console.error('Create reel:', error);
        res.status(500).json({ message: 'Could not publish reel.' });
    }
};

// ==========================================
// LIKE / UNLIKE REEL
// ==========================================

const toggleReelLike = async (req, res) => {
    const client = await pool.connect();

    try {
        const reelId = req.params.reelId;

        if (!/^\d+$/.test(reelId)) {
            return res.status(400).json({ message: 'Invalid reel.' });
        }

        await client.query('BEGIN');

        const reel = await client.query(
            'SELECT id, user_id FROM reels WHERE id = $1',
            [reelId]
        );

        if (!reel.rowCount) {
            await client.query('ROLLBACK');
            return res.status(404).json({ message: 'Reel not found.' });
        }

        const existing = await client.query(
            'SELECT id FROM reel_likes WHERE reel_id = $1 AND user_id = $2',
            [reelId, req.user.id]
        );

        const liked = !existing.rowCount;

        if (liked) {
            await client.query(
                `INSERT INTO reel_likes (reel_id, user_id)
                 VALUES ($1, $2)
                 ON CONFLICT DO NOTHING`,
                [reelId, req.user.id]
            );

            if (String(reel.rows[0].user_id) !== String(req.user.id)) {
                await client.query(
                    `INSERT INTO notifications
                    (recipient_id, sender_id, notification_type, reel_id)
                    VALUES ($1, $2, 'like', $3)`,
                    [reel.rows[0].user_id, req.user.id, reelId]
                );
            }
        } else {
            await client.query(
                'DELETE FROM reel_likes WHERE reel_id = $1 AND user_id = $2',
                [reelId, req.user.id]
            );
        }

        const count = await client.query(
            'SELECT COUNT(*)::int AS count FROM reel_likes WHERE reel_id = $1',
            [reelId]
        );

        await client.query('COMMIT');

        res.json({
            liked,
            likes_count: count.rows[0].count
        });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('Toggle reel like:', error);
        res.status(500).json({ message: 'Could not update like.' });
    } finally {
        client.release();
    }
};

// ==========================================
// GET REEL COMMENTS
// ==========================================

const getReelComments = async (req, res) => {
    try {
        const reelId = req.params.reelId;

        if (!/^\d+$/.test(reelId)) {
            return res.status(400).json({ message: 'Invalid reel.' });
        }

        const result = await pool.query(
            `SELECT c.id, c.reel_id, c.user_id, c.comment_text, c.created_at,
                    u.username, u.full_name, u.profile_image
             FROM reel_comments c
             JOIN users u ON u.id = c.user_id
             WHERE c.reel_id = $1
             ORDER BY c.created_at ASC`,
            [reelId]
        );

        res.json({ comments: result.rows });
    } catch (error) {
        console.error('Get reel comments:', error);
        res.status(500).json({ message: 'Could not load reel comments.' });
    }
};

// ==========================================
// ADD REEL COMMENT
// ==========================================

const addReelComment = async (req, res) => {
    try {
        const reelId = req.params.reelId;
        const comment = String(req.body.comment_text || '').trim();

        if (!/^\d+$/.test(reelId)) {
            return res.status(400).json({ message: 'Invalid reel.' });
        }

        if (!comment) {
            return res.status(400).json({ message: 'Write a comment first.' });
        }

        if (comment.length > 2200) {
            return res.status(400).json({ message: 'Comment is too long.' });
        }

        const reel = await pool.query(
            'SELECT id FROM reels WHERE id = $1',
            [reelId]
        );

        if (!reel.rowCount) {
            return res.status(404).json({ message: 'Reel not found.' });
        }

        const result = await pool.query(
            `INSERT INTO reel_comments (reel_id, user_id, comment_text)
             VALUES ($1, $2, $3)
             RETURNING id, reel_id, user_id, comment_text, created_at`,
            [reelId, req.user.id, comment]
        );

        const user = await pool.query(
            'SELECT username, full_name, profile_image FROM users WHERE id = $1',
            [req.user.id]
        );

        res.status(201).json({
            comment: {
                ...result.rows[0],
                ...user.rows[0]
            }
        });
    } catch (error) {
        console.error('Add reel comment:', error);
        res.status(500).json({ message: 'Could not add comment.' });
    }
};

// ==========================================
// DELETE REEL
// ==========================================

const deleteReel = async (req, res) => {
    try {
        const client = await pool.connect();
        let result;

        try {
            await client.query('BEGIN');

            const owned = await client.query(
                'SELECT video_url FROM reels WHERE id = $1 AND user_id = $2',
                [req.params.reelId, req.user.id]
            );

            if (!owned.rowCount) {
                await client.query('ROLLBACK');
                return res.status(404).json({
                    message: 'Reel not found or not yours.'
                });
            }

            await client.query(
                `UPDATE messages
                 SET message_text = COALESCE(
                    message_text,
                    'This reel is no longer available.'
                 ),
                 reel_id = NULL
                 WHERE reel_id = $1`,
                [req.params.reelId]
            );

            result = owned.rows[0];

            await client.query(
                'DELETE FROM reels WHERE id = $1 AND user_id = $2',
                [req.params.reelId, req.user.id]
            );

            await client.query('COMMIT');
        } catch (error) {
            await client.query('ROLLBACK').catch(() => {});
            throw error;
        } finally {
            client.release();
        }

        const filePath = path.join(
            __dirname,
            '..',
            result.video_url.replace(/^\//, '')
        );

        fs.unlink(filePath, () => {});

        res.json({ message: 'Reel deleted.' });
    } catch (error) {
        console.error('Delete reel:', error);
        res.status(500).json({ message: 'Could not delete reel.' });
    }
};

module.exports = {
    getReels,
    getUserReels,
    createReel,
    toggleReelLike,
    getReelComments,
    addReelComment,
    deleteReel
};
