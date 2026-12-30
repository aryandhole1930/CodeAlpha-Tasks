
(() => {
    const API = typeof API_BASE_URL !== 'undefined' ? API_BASE_URL : 'http://localhost:5000/api';
    const API_ORIGIN = API.replace(/\/api\/?$/, '');
    const token = localStorage.getItem('authToken');
    const user = (() => {
        try {
            return JSON.parse(localStorage.getItem('user') || 'null');
        } catch {
            return null;
        }
    })();

    const page = document.body.dataset.page || 'home';

    const icons = {
        home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
        search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
        reels: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m10 8 6 4-6 4zM3 9h18M8 3l4 6m4-6 4 6"/>',
        message: '<path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.5 9.5 0 0 1-4-.9L3 21l1.9-4.4A8.5 8.5 0 1 1 21 11.5Z"/>',
        bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
        user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
        plus: '<path d="M12 5v14M5 12h14"/>',
        menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
        heart: '<path d="M20.8 8.8c0 5.4-8.8 11-8.8 11s-8.8-5.6-8.8-11A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.8 2.4Z"/>',
        comment: '<path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.5 9.5 0 0 1-4-.9L3 21l1.9-4.4A8.5 8.5 0 1 1 21 11.5Z"/>',
        send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
        bookmark: '<path d="M6 4h12v17l-6-4-6 4z"/>',
        more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
        grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
        logout: '<path d="M10 17l5-5-5-5M15 12H3M12 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7"/>'
    };

    const icon = name =>
        `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.grid}</svg>`;

    const escapeHTML = value =>
        String(value ?? '').replace(/[&<>"']/g, c => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        }[c]));

    const mediaURL = value =>
        !value ? '' :
        /^https?:\/\//i.test(value) ? value :
        `${API_ORIGIN}${value.startsWith('/') ? '' : '/'}${value}`;

    const initials = value =>
        String(value || 'S')
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(x => x[0])
            .join('')
            .toUpperCase();

    const avatar = (src, name, size = '') =>
        src
            ? `<img class="avatar ${size}" src="${escapeHTML(mediaURL(src))}" alt="${escapeHTML(name || 'Profile photo')}" loading="lazy">`
            : `<span class="avatar ${size}" aria-label="${escapeHTML(name || 'User')}">${escapeHTML(initials(name))}</span>`;

    const timeAgo = date => {
        const seconds = Math.max(0, (Date.now() - new Date(date).getTime()) / 1000);

        if (seconds < 60) return 'now';
        if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
        if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
        if (seconds < 604800) return `${Math.floor(seconds / 86400)}d`;

        return new Date(date).toLocaleDateString();
    };

    
async function api(path, options = {}) {
    const headers = new Headers(options.headers || {});

    if (token) {
        headers.set('Authorization', `Bearer ${token}`);
    }

    if (
        options.body &&
        !(options.body instanceof FormData) &&
        !headers.has('Content-Type')
    ) {
        headers.set('Content-Type', 'application/json');
    }

    const endpoint = `${API.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`;

    let response;

    try {
        response = await fetch(endpoint, {
            ...options,
            headers
        });
    } catch (error) {
        throw new Error(`Cannot connect to Socio API: ${error.message}`);
    }

    const raw = await response.text();
    console.log('[SOCIO API]', {
    endpoint,
    status: response.status,
    response: raw.slice(0, 500)
});
    let data;

    try {
        data = raw ? JSON.parse(raw) : {};
    } catch {
        throw new Error(
            `API returned non-JSON response (${response.status}): ${raw.slice(0, 300)}`
        );
    }

    if (!response.ok) {
        const error = new Error(
            data.message || `Request failed (${response.status})`
        );

        error.status = response.status;
        throw error;
    }

    return data;
}


    function toast(message, type = 'success') {
        let region = document.querySelector('.toast-region');

        if (!region) {
            region = document.createElement('div');
            region.className = 'toast-region';
            region.setAttribute('aria-live', 'polite');
            document.body.append(region);
        }

        const item = document.createElement('div');
        item.className = `toast ${type === 'error' ? 'error' : ''}`;
        item.textContent = message;

        region.append(item);
        setTimeout(() => item.remove(), 3400);
    }

    function requireAuth() {
        if (!token) {
            location.href = 'login.html';
            return false;
        }

        return true;
    }

    function shell(title) {
        const links = [
            ['home', 'Home', 'home', 'home.html'],
            ['explore', 'Explore', 'search', 'explore.html'],
            ['reels', 'Reels', 'reels', 'reels.html'],
            ['messages', 'Messages', 'message', 'messages.html'],
            ['notifications', 'Activity', 'bell', 'notifications.html'],
            ['create-post', 'Create', 'plus', 'create-post.html'],
            ['profile', 'Profile', 'user', 'profile.html'],
            ['saved', 'Saved', 'bookmark', 'saved.html']
        ];

        const linkHTML = links.map(([key, label, ico, url]) => `
            <a class="nav-link ${page === key ? 'active' : ''}"
               href="${url}"
               title="${label}">
                <span class="nav-icon">${icon(ico)}</span>
                <span class="nav-text">${label}</span>
                ${key === 'notifications'
                    ? '<span class="nav-badge" id="notificationBadge" hidden></span>'
                    : ''}
            </a>
        `).join('');

        document.body.innerHTML = `
            <div class="app-shell is-collapsed" id="appShell">

                <aside class="sidebar">

                    <a class="brand" href="home.html">
                        <span class="brand-mark">s</span>
                        <span class="brand-word">so<span>cio.</span></span>
                    </a>

                    <div class="nav-label">YOUR SPACE</div>

                    <nav class="side-nav">
                        ${linkHTML}
                    </nav>

                    <div class="sidebar-bottom">
                        <button class="sidebar-toggle" id="logoutButton" title="Log out">
                            ${icon('logout')}
                            <span>Log out</span>
                        </button>
                    </div>

                </aside>

                <main class="app-main">

                    <header class="topbar">

                        <div class="topbar-title">${title}</div>

                        <div class="topbar-actions">

                            <a class="icon-btn topbar-message"
                               href="messages.html"
                               aria-label="Messages">
                                ${icon('message')}
                                <span class="topbar-dot" id="messagesBadge" hidden></span>
                            </a>

                            <a class="icon-btn"
                               href="notifications.html"
                               aria-label="Notifications">
                                ${icon('bell')}
                            </a>

                            <a class="topbar-profile-link"
                               href="profile.html"
                               aria-label="My profile">
                                ${avatar(
                                    user?.profile_image,
                                    user?.full_name || user?.username,
                                    'sm'
                                )}
                            </a>

                        </div>

                    </header>

                    <div class="page-wrap" id="pageContent"></div>

                </main>

                <nav class="mobile-nav">
                    ${[
                        ['home', 'home', 'home.html'],
                        ['explore', 'search', 'explore.html'],
                        ['create-post', 'plus', 'create-post.html'],
                        ['reels', 'reels', 'reels.html'],
                        ['profile', 'user', 'profile.html']
                    ].map(([key, ico, url]) => `
                        <a class="${page === key ? 'active' : ''}"
                           href="${url}"
                           aria-label="${key}">
                            ${icon(ico)}
                        </a>
                    `).join('')}
                </nav>

            </div>
        `;

        document.getElementById('logoutButton').addEventListener('click', () => {
            localStorage.removeItem('authToken');
            localStorage.removeItem('user');
            location.href = 'login.html';
        });

        updateUnread();
    }

    async function updateUnread() {
        try {
            const d = await api('/notifications/unread-count');
            const badge = document.getElementById('notificationBadge');

            if (badge && Number(d.unreadCount) > 0) {
                badge.hidden = false;
                badge.textContent =
                    Number(d.unreadCount) > 99 ? '99+' : d.unreadCount;
            }
        } catch (_) {}

        try {
            const d = await api('/messages');

            const count = (d.conversations || []).reduce(
                (sum, item) => sum + Number(item.unread_count || 0),
                0
            );

            const badge = document.getElementById('messagesBadge');

            if (badge && count > 0) {
                badge.hidden = false;
            }
        } catch (_) {}
    }

    async function followUser(id, button) {
        const was = button.dataset.following === 'true';
        button.disabled = true;

        try {
            if (was) {
                await api('/follows', {
                    method: 'DELETE',
                    body: JSON.stringify({ following_id: id })
                });
            } else {
                await api('/follows', {
                    method: 'POST',
                    body: JSON.stringify({ following_id: id })
                });
            }

            button.dataset.following = String(!was);
            button.textContent = was ? 'Follow' : 'Following';
            button.classList.toggle('following', !was);

            toast(
                was
                    ? 'You unfollowed this account.'
                    : 'You are now following this account.'
            );

            document.dispatchEvent(
                new CustomEvent('socio:follow', {
                    detail: { id, following: !was }
                })
            );

        } catch (e) {
            toast(e.message, 'error');
        } finally {
            button.disabled = false;
        }
    }

    function followButton(id, following = false) {
        return `
            <button class="follow-btn ${following ? 'following' : ''}"
                    data-follow-id="${id}"
                    data-following="${following}">
                ${following ? 'Following' : 'Follow'}
            </button>
        `;
    }

    function bindFollow(root = document) {
        root.querySelectorAll('[data-follow-id]').forEach(button => {
            if (button.dataset.bound) return;

            button.dataset.bound = '1';

            button.addEventListener('click', () => {
                followUser(button.dataset.followId, button);
            });
        });
    }

    async function shareReel(reelId) {
        const d = await api('/messages');
        const conversations = d.conversations || [];

        const overlay = document.createElement('dialog');
        overlay.className = 'share-dialog';

        overlay.innerHTML = `
            <form method="dialog" class="share-dialog-card">
                <div class="section-heading">
                    <h3>Send reel</h3>
                    <button class="icon-btn" value="cancel" aria-label="Close">×</button>
                </div>
                <input class="search-input"
                       id="shareSearch"
                       placeholder="Find someone to send it to">
                <div class="user-list" id="shareUsers"></div>
            </form>
        `;

        document.body.append(overlay);

        const list = overlay.querySelector('#shareUsers');

        const draw = items => {
            list.innerHTML = items.map(c => `
                <div class="user-row">
                    ${avatar(c.profile_image, c.full_name || c.username, 'sm')}
                    <div class="user-row-info">
                        <strong>${escapeHTML(c.full_name || c.username)}</strong>
                        <small>@${escapeHTML(c.username)}</small>
                    </div>
                    <button type="button"
                            class="btn secondary"
                            data-send-to="${c.user_id}">
                        Send
                    </button>
                </div>
            `).join('') || `
                <p class="muted small">
                    No recent conversations. Start a chat from Messages first.
                </p>
            `;

            list.querySelectorAll('[data-send-to]').forEach(b => {
                b.addEventListener('click', async () => {
                    b.disabled = true;

                    try {
                        await api('/messages', {
                            method: 'POST',
                            body: JSON.stringify({
                                recipient_id: b.dataset.sendTo,
                                reel_id: reelId
                            })
                        });

                        toast('Reel sent.');
                        overlay.close();
                        overlay.remove();

                    } catch (e) {
                        toast(e.message, 'error');
                        b.disabled = false;
                    }
                });
            });
        };

        draw(conversations);

        overlay.querySelector('#shareSearch').addEventListener('input', async e => {
            const q = e.target.value.trim();

            if (q.length < 2) {
                draw(conversations);
                return;
            }

            try {
                const r = await api(
                    `/discover/search?q=${encodeURIComponent(q)}`
                );

                draw((r.users || []).map(u => ({
                    ...u,
                    user_id: u.id
                })));

            } catch (err) {
                toast(err.message, 'error');
            }
        });

        overlay.addEventListener('close', () => overlay.remove());
        overlay.showModal();
    }

    window.Socio = {
        API,
        token,
        user,
        page,
        api,
        toast,
        requireAuth,
        shell,
        icon,
        escapeHTML,
        mediaURL,
        avatar,
        timeAgo,
        followButton,
        bindFollow,
        shareReel
    };

})();
