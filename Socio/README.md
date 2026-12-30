# Socio — Social Media Platform

Socio is a responsive social platform built with HTML, CSS and vanilla JavaScript on the frontend, Express.js on the backend, and PostgreSQL for persistence.

## Features

- Registration and login with bcrypt password hashing and JWT authentication.
- Home feed with **Following** and **Discover** views.
- Photo and text posts, likes, comments, post deletion and saved posts.
- User search, account discovery, follow/unfollow, public profiles, profile editing, follower/following lists.
- Stories with image upload, a 24-hour expiry, view tracking and deletion of your own stories.
- Reels with video upload, autoplay when visible, likes, deletion of your own reels and sharing reels in direct messages.
- One-to-one direct messages, conversation list, message polling, and read receipts.
- Activity notifications for follows, post likes and comments.
- Responsive desktop sidebar, compact icon navigation, and mobile bottom navigation.

## Requirements

- Node.js 18 or later
- PostgreSQL
- A modern browser

## Setup

1. Open a terminal in `backend/` and install dependencies:

   ```bash
   npm install
   ```

2. Create a PostgreSQL database named `social_media_db` (or use your existing Socio database).

3. Configure `backend/.env` locally. Do not commit or share this file:

   ```env
   PORT=5000
   DB_USER=postgres
   DB_HOST=localhost
   DB_NAME=social_media_db
   DB_PASSWORD=your_local_postgres_password
   DB_PORT=5432
   JWT_SECRET=replace_with_a_long_random_secret
   JWT_EXPIRES_IN=1d
   ```

4. **Apply the new feature migration once** using pgAdmin:
   - Open pgAdmin and select your `social_media_db` database.
   - Open **Tools → Query Tool**.
   - Open `backend/migrations/001_social_features.sql` and execute the complete SQL file.
   - The migration adds `stories`, `story_views`, `reels`, `reel_likes`, `conversations`, `messages`, and `saved_posts`. It does not delete existing users, posts, likes, comments or follows.

   Apply this migration before starting the updated frontend/backend. The new endpoints use these tables.

5. Start the API from the `backend/` directory:

   ```bash
   npm run dev
   ```

   The API runs at `http://localhost:5000`.

6. Open `frontend/index.html` with VS Code Live Server. The entry page redirects to login or home depending on whether a token is present.

## Optional demo data (local showcase)

If you want a populated local demo, first complete the database migration, then run this from `backend/`:

```bash
npm run seed:demo -- your_username
```

This creates or refreshes eight clearly labelled `socio_*` demo accounts and sixteen sample photo posts, then follows those demo accounts from the username you provide so the Following feed has content. All demo accounts use the local-only password `SocioDemo@123`. Do not use these demo credentials in a public deployment. You can also omit the username argument to seed the accounts and posts without automatically following them.

## Important notes

- The frontend API base URL is configured in `frontend/js/config.js` and defaults to `http://localhost:5000/api`.
- Uploaded images and videos are stored in `backend/uploads/`. Keep this folder when moving the project if you want to retain locally stored media.
- The messages interface polls for new messages every five seconds. It is not a WebSocket-based realtime system.
- Reels currently support MP4, WebM and MOV uploads up to 50 MB. Image uploads are limited to 5 MB.
- Stories are image-based and expire after 24 hours.
- New accounts and posts come from actual registrations and uploads. Socio does not insert fabricated accounts or sample engagement into your database.
- Stories and Reels are distinct from posts and use their own tables.

## API areas

- `/api/auth` — registration and login
- `/api/users` — own profile, profile editing and statistics
- `/api/discover` — people search, suggestions and public profiles
- `/api/posts` — create, feed, discover and delete posts
- `/api/likes`, `/api/comments`, `/api/follows` — post engagement and relationships
- `/api/stories` — story creation, viewing and deletion
- `/api/reels` — reel upload, feed, likes and deletion
- `/api/messages` — conversations and direct messages
- `/api/notifications` — activity notifications
- `/api/saved` — saved posts

## Security reminders

Never upload `.env`, database credentials, JWT secrets, or real access tokens. Use a strong, unique JWT secret for local development and rotate it if it is ever exposed.
