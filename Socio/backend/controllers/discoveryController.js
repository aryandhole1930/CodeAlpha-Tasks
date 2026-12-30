const pool = require('../config/db');

const searchUsers = async (req, res) => {
    try {
        const viewerId = req.user.id;
        const q = String(req.query.q || '').trim().replace(/^@/, '');
        if (q.length < 2) return res.json({ users: [] });
        const result = await pool.query(
            `SELECT u.id, u.username, u.full_name, u.profile_image, u.bio,
                EXISTS(SELECT 1 FROM followers f WHERE f.follower_id=$1 AND f.following_id=u.id) AS is_following,
                (SELECT COUNT(*) FROM followers f WHERE f.following_id=u.id) AS followers_count
             FROM users u WHERE u.id <> $1
               AND (u.username ILIKE $2 OR COALESCE(u.full_name,'') ILIKE $2)
             ORDER BY is_following ASC, followers_count DESC, u.username ASC LIMIT 30`,
            [viewerId, `%${q}%`]
        );
        res.json({ users: result.rows });
    } catch (error) {
        console.error('Search users:', error);
        res.status(500).json({ message: 'Could not search users.' });
    }
};

const getSuggestions = async (req, res) => {
    try {
        const viewerId = req.user.id;
        const result = await pool.query(
            `SELECT u.id, u.username, u.full_name, u.profile_image, u.bio,
                (SELECT COUNT(*) FROM followers f WHERE f.following_id=u.id) AS followers_count,
                (SELECT COUNT(*) FROM posts p WHERE p.user_id=u.id) AS posts_count
             FROM users u
             WHERE u.id <> $1
               AND NOT EXISTS (SELECT 1 FROM followers f WHERE f.follower_id=$1 AND f.following_id=u.id)
             ORDER BY followers_count DESC, posts_count DESC, u.created_at DESC
             LIMIT 12`, [viewerId]
        );
        res.json({ users: result.rows });
    } catch (error) {
        console.error('User suggestions:', error);
        res.status(500).json({ message: 'Could not load suggestions.' });
    }
};

const getPublicProfile = async (req, res) => {
    try {
        const userId = req.params.userId;
        if (!/^\d+$/.test(userId)) return res.status(400).json({ message: 'Invalid user ID.' });
        const viewerId = req.user.id;
        const result = await pool.query(
            `SELECT u.id,u.username,u.full_name,u.bio,u.profile_image,u.created_at,
                (SELECT COUNT(*) FROM posts p WHERE p.user_id=u.id) AS posts_count,
                (SELECT COUNT(*) FROM followers f WHERE f.following_id=u.id) AS followers_count,
                (SELECT COUNT(*) FROM followers f WHERE f.follower_id=u.id) AS following_count,
                EXISTS(SELECT 1 FROM followers f WHERE f.follower_id=$2 AND f.following_id=u.id) AS is_following
             FROM users u WHERE u.id=$1`, [userId, viewerId]
        );
        if (!result.rows.length) return res.status(404).json({ message: 'User not found.' });
        const posts = await pool.query(
            `SELECT p.id,p.caption,p.image_url,p.created_at,
                (SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id) AS likes_count,
                EXISTS(SELECT 1 FROM likes l WHERE l.post_id=p.id AND l.user_id=$2) AS liked_by_user
             FROM posts p WHERE p.user_id=$1 ORDER BY p.created_at DESC`, [userId, viewerId]
        );
        res.json({ user: result.rows[0], posts: posts.rows });
    } catch (error) {
        console.error('Public profile:', error);
        res.status(500).json({ message: 'Could not load profile.' });
    }
};

module.exports = { searchUsers, getSuggestions, getPublicProfile };
