const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing from environment variables.');

const pool = require('./config/db');
const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));

app.get('/', (_req, res) => res.json({ message: 'Socio API is running.' }));
app.get('/api/db-test', async (_req, res) => {
    try {
        const result = await pool.query('SELECT NOW()');
        res.json({ message: 'Database connection successful.', databaseTime: result.rows[0].now });
    } catch (error) {
        console.error('Database test:', error);
        res.status(500).json({ message: 'Database connection failed.' });
    }
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/discover', require('./routes/discoveryRoutes'));
app.use('/api/posts', require('./routes/postRoutes'));
app.use('/api/likes', require('./routes/likeRoutes'));
app.use('/api/comments', require('./routes/commentRoutes'));
app.use('/api/follows', require('./routes/followRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/messages', require('./routes/messageRoutes'));
app.use('/api/reels', require('./routes/reelRoutes'));
app.use('/api/saved', require('./routes/savedRoutes'));
app.use('/api/stories', require('./routes/storyRoutes'));

app.get('/api/protected', require('./middleware/authMiddleware'), (req, res) => {
    res.json({ message: 'Protected route accessed.', user: req.user });
});

app.use((err, _req, res, _next) => {
    console.error('API error:', err);
    if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ message: 'The selected file is too large.' });
    res.status(400).json({ message: err.message || 'Request could not be processed.' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Socio API running at http://localhost:${PORT}`));
