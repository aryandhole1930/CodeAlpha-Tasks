const pool = require('../config/db');

const savePost = async (req, res) => {
    try {
        const postId = String(req.body.post_id || '');
        if (!/^\d+$/.test(postId)) return res.status(400).json({ message: 'A valid post ID is required.' });
        const result = await pool.query(
            'INSERT INTO saved_posts(post_id,user_id) SELECT id,$2 FROM posts WHERE id=$1 ON CONFLICT(post_id,user_id) DO NOTHING RETURNING id',
            [postId, req.user.id]
        );
        if (!result.rowCount) {
            const exists = await pool.query('SELECT id FROM posts WHERE id=$1', [postId]);
            if (!exists.rowCount) return res.status(404).json({ message: 'Post not found.' });
        }
        res.json({ saved: true });
    } catch (error) { console.error('Save post:', error); res.status(500).json({ message: 'Could not save post.' }); }
};

const unsavePost = async (req, res) => {
    try {
        const postId = String(req.body.post_id || '');
        if (!/^\d+$/.test(postId)) return res.status(400).json({ message: 'A valid post ID is required.' });
        await pool.query('DELETE FROM saved_posts WHERE post_id=$1 AND user_id=$2', [postId, req.user.id]);
        res.json({ saved: false });
    } catch (error) { console.error('Unsave post:', error); res.status(500).json({ message: 'Could not remove saved post.' }); }
};

const getSavedPosts = async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT p.id,p.caption,p.image_url,p.created_at,u.id AS user_id,u.username,u.full_name,u.profile_image,
                (SELECT COUNT(*) FROM likes l WHERE l.post_id=p.id) AS likes_count,
                EXISTS(SELECT 1 FROM likes l WHERE l.post_id=p.id AND l.user_id=$1) AS liked_by_user,
                TRUE AS is_saved
             FROM saved_posts s JOIN posts p ON p.id=s.post_id JOIN users u ON u.id=p.user_id
             WHERE s.user_id=$1 ORDER BY s.created_at DESC`, [req.user.id]
        );
        res.json({ posts: result.rows });
    } catch (error) { console.error('Get saved posts:', error); res.status(500).json({ message: 'Could not load saved posts.' }); }
};

module.exports = { savePost, unsavePost, getSavedPosts };
