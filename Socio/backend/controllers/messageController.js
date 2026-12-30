const pool = require('../config/db');

const getConversations = async (req, res) => {
    try {
        const userId = req.user.id;
        const result = await pool.query(
            `SELECT c.id AS conversation_id,
                u.id AS user_id,u.username,u.full_name,u.profile_image,
                m.id AS last_message_id,m.message_text,m.reel_id,m.created_at AS last_message_at,m.sender_id,
                (SELECT COUNT(*) FROM messages unread WHERE unread.conversation_id=c.id AND unread.recipient_id=$1 AND unread.is_read=FALSE) AS unread_count
             FROM conversations c
             JOIN users u ON u.id=CASE WHEN c.user_one_id=$1 THEN c.user_two_id ELSE c.user_one_id END
             LEFT JOIN LATERAL (SELECT * FROM messages WHERE conversation_id=c.id ORDER BY created_at DESC,id DESC LIMIT 1) m ON TRUE
             WHERE c.user_one_id=$1 OR c.user_two_id=$1
             ORDER BY COALESCE(m.created_at,c.created_at) DESC`, [userId]
        );
        res.json({ conversations: result.rows });
    } catch (error) {
        console.error('Get conversations:', error);
        res.status(500).json({ message: 'Could not load conversations.' });
    }
};

const getMessages = async (req, res) => {
    try {
        const userId = req.user.id;
        const otherId = String(req.params.userId);
        if (!/^\d+$/.test(otherId) || otherId === String(userId)) return res.status(400).json({ message: 'Invalid conversation.' });
        const low = Math.min(Number(userId), Number(otherId));
        const high = Math.max(Number(userId), Number(otherId));
        const convo = await pool.query('SELECT id FROM conversations WHERE user_one_id=$1 AND user_two_id=$2', [low, high]);
        if (!convo.rows.length) return res.json({ messages: [] });
        const conversationId = convo.rows[0].id;
        const messages = await pool.query(
            `SELECT m.id,m.sender_id,m.recipient_id,m.message_text,m.reel_id,m.is_read,m.created_at,
                r.video_url AS reel_video_url,r.caption AS reel_caption,
                u.username AS sender_username
             FROM (SELECT * FROM messages WHERE conversation_id=$1 ORDER BY created_at DESC,id DESC LIMIT 300) m
             JOIN users u ON u.id=m.sender_id
             LEFT JOIN reels r ON r.id=m.reel_id
             ORDER BY m.created_at ASC,m.id ASC`, [conversationId]
        );
        await pool.query('UPDATE messages SET is_read=TRUE WHERE conversation_id=$1 AND recipient_id=$2 AND is_read=FALSE', [conversationId, userId]);
        res.json({ conversationId, messages: messages.rows });
    } catch (error) {
        console.error('Get messages:', error);
        res.status(500).json({ message: 'Could not load messages.' });
    }
};

const sendMessage = async (req, res) => {
    const client = await pool.connect();
    try {
        const senderId = Number(req.user.id);
        const { recipient_id, message_text, reel_id } = req.body;
        if (!/^\d+$/.test(String(recipient_id || '')) || Number(recipient_id) === senderId) {
            return res.status(400).json({ message: 'Choose a valid recipient.' });
        }
        const cleanText = typeof message_text === 'string' ? message_text.trim() : '';
        if (!cleanText && !/^\d+$/.test(String(reel_id || ''))) return res.status(400).json({ message: 'Write a message or share a reel.' });
        if (cleanText.length > 2000) return res.status(400).json({ message: 'Messages must be 2,000 characters or fewer.' });
        await client.query('BEGIN');
        const low = Math.min(senderId, Number(recipient_id));
        const high = Math.max(senderId, Number(recipient_id));
        const other = await client.query('SELECT id FROM users WHERE id=$1', [recipient_id]);
        if (!other.rows.length) { await client.query('ROLLBACK'); return res.status(404).json({ message: 'User not found.' }); }
        const convo = await client.query(
            `INSERT INTO conversations(user_one_id,user_two_id) VALUES($1,$2)
             ON CONFLICT(user_one_id,user_two_id) DO UPDATE SET user_one_id=EXCLUDED.user_one_id
             RETURNING id`, [low, high]
        );
        const conversationId = convo.rows[0].id;
        const inserted = await client.query(
            `INSERT INTO messages(conversation_id,sender_id,recipient_id,message_text,reel_id)
             VALUES($1,$2,$3,$4,$5)
             RETURNING id,sender_id,recipient_id,message_text,reel_id,is_read,created_at`,
            [conversationId, senderId, recipient_id, cleanText || null, reel_id || null]
        );
        await client.query('COMMIT');
        res.status(201).json({ message: inserted.rows[0], conversationId });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('Send message:', error);
        res.status(500).json({ message: 'Could not send message.' });
    } finally { client.release(); }
};

module.exports = { getConversations, getMessages, sendMessage };
