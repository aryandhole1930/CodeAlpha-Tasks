require('dotenv').config();
const bcrypt = require('bcryptjs');
const pool = require('../config/db');

// Optional local showcase data. These are clearly labelled demo accounts.
const demoUsers = [
    { username: 'socio_maya', name: 'Maya Kapoor', bio: 'Collecting little moments, big skies and good coffee.', avatar: 'photo-1534528741775-53994a69daeb', posts: [['A slower morning, exactly what I needed.','photo-1470252649378-9c29740c9fa8'],['A little colour for an ordinary day.','photo-1490750967868-88aa4486c946']] },
    { username: 'socio_aarav', name: 'Aarav Mehta', bio: 'Design, city walks and everything in between.', avatar: 'photo-1500648767791-00dcc994a43e', posts: [['Found a new favourite corner of the city.','photo-1518005020951-eccb494ad742'],['Chasing the last light.','photo-1500530855697-b586d89ba3ee']] },
    { username: 'socio_isha', name: 'Isha Rao', bio: 'Travel notes • films • little adventures.', avatar: 'photo-1494790108377-be9c29b29330', posts: [['Somewhere between the mountains and the clouds.','photo-1470770841072-f978cf4d019e'],['The kind of view that makes you pause.','photo-1519681393784-d120267933ba']] },
    { username: 'socio_ryan', name: 'Ryan D’Souza', bio: 'Making things. Learning things. Repeat.', avatar: 'photo-1506794778202-cad84cf45f1d', posts: [['Weekend reset by the water.','photo-1507525428034-b723cf961d3e'],['A few frames from the weekend.','photo-1518837695005-2083093ee35b']] },
    { username: 'socio_anaya', name: 'Anaya Shah', bio: 'Books, brunch and beautiful details.', avatar: 'photo-1524504388940-b1c1722653e1', posts: [['A table full of reasons to stay longer.','photo-1490645935967-10de6ba17061'],['A tiny reminder to enjoy the in-between.','photo-1490730141103-6cac27aaab94']] },
    { username: 'socio_kabir', name: 'Kabir Nair', bio: 'Frames from the road less travelled.', avatar: 'photo-1535713875002-d1d0cf377fde', posts: [['Roads that lead to nowhere and everywhere.','photo-1464822759023-fed622ff2c3b'],['Nature never misses.','photo-1441974231531-c6227db76b6e']] },
    { username: 'socio_riya', name: 'Riya Malhotra', bio: 'Style is in the small things.', avatar: 'photo-1544005313-94ddf0286df2', posts: [['A little outfit, a lot of confidence.','photo-1483985988355-763728e1935b'],['Sunday details.','photo-1490481651871-ab68de25d43d']] },
    { username: 'socio_dev', name: 'Dev Patel', bio: 'Tech, music and late-night ideas.', avatar: 'photo-1507003211169-0a1dd7228f2d', posts: [['Ideas look better outside the screen.','photo-1497366754035-f200968a6e72'],['One more project, one more lesson.','photo-1519389950473-47ba0277781c']] }
];

const image = id => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1080&q=85`;

(async () => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const passwordHash = await bcrypt.hash('SocioDemo@123', 10);
        const ids = [];
        for (const person of demoUsers) {
            const user = await client.query(
                `INSERT INTO users(username,email,password_hash,full_name,bio,profile_image)
                 VALUES($1,$2,$3,$4,$5,$6)
                 ON CONFLICT(username) DO UPDATE SET email=EXCLUDED.email,password_hash=EXCLUDED.password_hash,full_name=EXCLUDED.full_name,bio=EXCLUDED.bio,profile_image=EXCLUDED.profile_image
                 RETURNING id,username`,
                [person.username, `${person.username}@socio.local`, passwordHash, person.name, person.bio, image(person.avatar)]
            );
            const userId = user.rows[0].id;
            ids.push(userId);
            for (const [caption, photo] of person.posts) {
                await client.query(
                    `INSERT INTO posts(user_id,caption,image_url)
                     SELECT $1,$2,$3
                     WHERE NOT EXISTS(SELECT 1 FROM posts WHERE user_id=$1 AND caption=$2)`,
                    [userId, caption, image(photo)]
                );
            }
        }
        const ownerUsername = String(process.argv[2] || '').trim().toLowerCase();
        if (ownerUsername) {
            const owner = await client.query('SELECT id FROM users WHERE username=$1', [ownerUsername]);
            if (!owner.rowCount) throw new Error(`Could not find your account @${ownerUsername}.`);
            for (const demoId of ids) {
                await client.query('INSERT INTO followers(follower_id,following_id) VALUES($1,$2) ON CONFLICT(follower_id,following_id) DO NOTHING', [owner.rows[0].id, demoId]);
            }
        }
        await client.query('COMMIT');
        console.log(`Demo setup complete: ${demoUsers.length} demo accounts and ${demoUsers.reduce((n,u)=>n+u.posts.length,0)} posts.`);
        console.log('Demo login password for all demo accounts: SocioDemo@123');
        console.log(ownerUsername ? `Your account @${ownerUsername} now follows the demo accounts.` : 'To populate your Following feed, run this script again with your username as the argument.');
    } catch (error) {
        await client.query('ROLLBACK').catch(()=>{});
        console.error('Demo seed failed:', error.message);
        process.exitCode = 1;
    } finally {
        client.release();
        await pool.end();
    }
})();
