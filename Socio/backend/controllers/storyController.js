const pool = require('../config/db');
const fs = require('fs');
const path = require('path');

const getStories = async (req, res) => {
    try {
        const userId = req.user.id;
        const result = await pool.query(
            `SELECT s.id,s.user_id,s.image_url,s.caption,s.created_at,s.expires_at,
                u.username,u.full_name,u.profile_image,
                EXISTS(SELECT 1 FROM story_views v WHERE v.story_id=s.id AND v.user_id=$1) AS viewed_by_user,
                (SELECT COUNT(*) FROM story_views v WHERE v.story_id=s.id) AS views_count
             FROM stories s JOIN users u ON u.id=s.user_id
             WHERE s.expires_at>NOW()
               AND (s.user_id=$1 OR EXISTS(SELECT 1 FROM followers f WHERE f.follower_id=$1 AND f.following_id=s.user_id))
             ORDER BY s.created_at ASC`, [userId]
        );
        const groups = new Map();
        for (const story of result.rows) {
            const key = String(story.user_id);
            if (!groups.has(key)) groups.set(key, { user_id: story.user_id, username: story.username, full_name: story.full_name, profile_image: story.profile_image, stories: [] });
            groups.get(key).stories.push(story);
        }
        const ordered = [...groups.values()].sort((a,b) => new Date(b.stories[b.stories.length-1].created_at) - new Date(a.stories[a.stories.length-1].created_at));
        res.json({ stories: ordered });
    } catch (error) { console.error('Get stories:', error); res.status(500).json({ message: 'Could not load stories.' }); }
};

const createStory = async (req, res) => {
    try {
        if (!req.file) return res.status(400).json({ message: 'Choose an image for your story.' });
        const caption = String(req.body.caption || '').trim().slice(0,500);
        const imageUrl = `/uploads/${req.file.filename}`;
        const result = await pool.query('INSERT INTO stories(user_id,image_url,caption) VALUES($1,$2,$3) RETURNING *', [req.user.id,imageUrl,caption||null]);
        res.status(201).json({ story: result.rows[0] });
    } catch (error) { console.error('Create story:', error); res.status(500).json({ message: 'Could not publish story.' }); }
};

const viewStory = async (req, res) => {
    try {
        const storyId = req.params.storyId;
        if (!/^\d+$/.test(storyId)) return res.status(400).json({ message: 'Invalid story.' });
        const story = await pool.query(`SELECT s.id FROM stories s WHERE s.id=$1 AND s.expires_at>NOW() AND (s.user_id=$2 OR EXISTS(SELECT 1 FROM followers f WHERE f.follower_id=$2 AND f.following_id=s.user_id))`, [storyId, req.user.id]);
        if (!story.rowCount) return res.status(404).json({ message: 'Story has expired.' });
        await pool.query('INSERT INTO story_views(story_id,user_id) VALUES($1,$2) ON CONFLICT(story_id,user_id) DO NOTHING', [storyId,req.user.id]);
        res.json({ viewed: true });
    } catch (error) { console.error('View story:', error); res.status(500).json({ message: 'Could not record story view.' }); }
};

const deleteStory = async (req, res) => {
    try {
        const result = await pool.query('DELETE FROM stories WHERE id=$1 AND user_id=$2 RETURNING image_url', [req.params.storyId,req.user.id]);
        if (!result.rowCount) return res.status(404).json({ message: 'Story not found or not yours.' });
        const filePath = path.join(__dirname,'..',result.rows[0].image_url.replace(/^\//,''));
        fs.unlink(filePath,()=>{});
        res.json({ message: 'Story deleted.' });
    } catch (error) { console.error('Delete story:', error); res.status(500).json({ message: 'Could not delete story.' }); }
};

module.exports = { getStories, createStory, viewStory, deleteStory };
