
(() => {
    const S = window.Socio;

    if (!S.requireAuth()) return;

    S.shell('Profile');

    const root = document.getElementById('pageContent');
    const targetId = new URLSearchParams(location.search).get('id');

    let profile = null;
    let profilePosts = [];
    let profileReels = [];
 

    root.innerHTML = '<div class="muted">Loading profile…</div>';

    // ==========================================
    // FOLLOWERS / FOLLOWING
    // ==========================================

    async function openList(type) {
        try {
            const data = await S.api(`/follows/${type}/${profile.id}`);
            const rows = data[type] || [];

            const dialog = document.createElement('dialog');
            dialog.className = 'share-dialog';

            const people = rows.map(person => `
                <div class="user-row">
                    ${S.avatar(
                        person.profile_image,
                        person.full_name || person.username,
                        'sm'
                    )}

                    <div class="user-row-info">
                        <strong>
                            <a href="profile.html?id=${person.id}">
                                ${S.escapeHTML(person.full_name || person.username)}
                            </a>
                        </strong>
                        <small>@${S.escapeHTML(person.username)}</small>
                    </div>
                </div>
            `).join('') || '<p class="muted small">No accounts here yet.</p>';

            dialog.innerHTML = `
                <div class="share-dialog-card">
                    <div class="section-heading">
                        <h3>${type === 'followers' ? 'Followers' : 'Following'}</h3>
                        <button class="icon-btn" aria-label="Close">×</button>
                    </div>
                    <div class="user-list">${people}</div>
                </div>
            `;

            dialog.querySelector('button').onclick = () => dialog.close();
            dialog.addEventListener('close', () => dialog.remove());

            document.body.append(dialog);
            dialog.showModal();

        } catch (error) {
            S.toast(error.message, 'error');
        }
    }

    // ==========================================
    // OPEN REEL VIEWER
    // ==========================================

    function openReel(reel) {
        const dialog = document.createElement('dialog');
        dialog.className = 'share-dialog reel-profile-dialog';

        dialog.innerHTML = `
            <div class="share-dialog-card">
                <div class="section-heading">
                    <h3>@${S.escapeHTML(reel.username)}</h3>
                    <button class="icon-btn" aria-label="Close">×</button>
                </div>

                <video
                    src="${S.escapeHTML(S.mediaURL(reel.video_url))}"
                    controls
                    autoplay
                    playsinline
                    loop
                    style="width:100%;max-height:70vh;border-radius:12px;background:#000"
                ></video>

                <p>${S.escapeHTML(reel.caption || '')}</p>
            </div>
        `;

        dialog.querySelector('button').onclick = () => dialog.close();

        dialog.addEventListener('close', () => {
            dialog.querySelector('video')?.pause();
            dialog.remove();
        });

        document.body.append(dialog);
        dialog.showModal();
    }

    // ==========================================
    // RENDER POSTS
    // ==========================================

    function renderPosts() {
        const container = document.getElementById('profilePosts');

        const tiles = profilePosts.map(post => {
            const likes = Number(post.likes_count) || 0;

            return post.image_url ? `
                <div class="profile-tile">
                    <img
                        src="${S.escapeHTML(S.mediaURL(post.image_url))}"
                        alt="Post by ${S.escapeHTML(profile.username)}"
                        loading="lazy"
                    >
                    <span class="tile-stats">♥ ${likes}</span>
                </div>
            ` : `
                <div class="profile-tile text-post-tile">
                    <div>${S.escapeHTML(post.caption || '')}</div>
                    <span class="tile-stats">♥ ${likes}</span>
                </div>
            `;
        }).join('');

        const own = String(profile.id) === String(S.user?.id);

        const empty = `
            <div class="empty-state" style="grid-column:1/-1">
                <h3>No photo posts yet</h3>
                <p>
                    ${own
                        ? 'Share your first photo and it will appear here.'
                        : 'This account has not shared any photo posts yet.'
                    }
                </p>
                ${own
                    ? '<a class="btn" href="create-post.html">Create a post</a>'
                    : ''
                }
            </div>
        `;

        container.innerHTML = tiles || empty;
    }

    // ==========================================
    // RENDER REELS
    // ==========================================

    function renderReels() {
        const container = document.getElementById('profileReels');

        const tiles = profileReels.map(reel => `
            <button
                class="profile-tile profile-reel-tile"
                type="button"
                data-open-profile-reel="${reel.id}"
            >
                <video
                    src="${S.escapeHTML(S.mediaURL(reel.video_url))}"
                    muted
                    playsinline
                    preload="metadata"
                ></video>

                <span class="profile-reel-play">▷</span>

                <span class="tile-stats">
                    ♥ ${Number(reel.likes_count) || 0}
                </span>
            </button>
        `).join('');

        const own = String(profile.id) === String(S.user?.id);

        container.innerHTML = tiles || `
            <div class="empty-state" style="grid-column:1/-1">
                <h3>No reels yet</h3>
                <p>
                    ${own
                        ? 'Share your first reel with the community.'
                        : 'This account has not shared any reels yet.'
                    }
                </p>
                ${own
                    ? '<a class="btn" href="reels.html">Create a reel</a>'
                    : ''
                }
            </div>
        `;

        container.querySelectorAll('[data-open-profile-reel]').forEach(button => {
            button.onclick = () => {
                const reel = profileReels.find(
                    item => String(item.id) === button.dataset.openProfileReel
                );

                if (reel) openReel(reel);
            };
        });
    }

    // ==========================================
    // PROFILE CONTENT TABS
    // ==========================================

    function showTab(tab) {
        const postsPanel = document.getElementById('profilePosts');
        const reelsPanel = document.getElementById('profileReels');

        const postsButton = document.getElementById('postsTab');
        const reelsButton = document.getElementById('reelsTab');

        postsPanel.hidden = tab !== 'posts';
        reelsPanel.hidden = tab !== 'reels';

        postsButton.classList.toggle('active', tab === 'posts');
        reelsButton.classList.toggle('active', tab === 'reels');

        postsButton.setAttribute('aria-selected', String(tab === 'posts'));
        reelsButton.setAttribute('aria-selected', String(tab === 'reels'));
    }

    // ==========================================
    // PROFILE RENDER
    // ==========================================

    function render(data, stats) {
        profile = data.user;

        const own = String(profile.id) === String(S.user?.id);
profilePosts = (data.posts || []).filter(post => !isReelItem(post));

        const actions = own
            ? `
                <button class="btn secondary" id="editProfile">Edit profile</button>
                <a class="btn secondary" href="saved.html">Saved posts</a>
            `
            : `
                ${S.followButton(profile.id, profile.is_following)}
                <a class="btn secondary" href="messages.html?to=${profile.id}">
                    Message
                </a>
            `;

        const bio = profile.bio
            ? `\n${S.escapeHTML(profile.bio)}`
            : '\n<span class="muted">No bio yet.</span>';

        root.innerHTML = `
            <div class="profile-header">
                ${S.avatar(
                    profile.profile_image,
                    profile.full_name || profile.username,
                    'xl'
                )}

                <div class="profile-details">
                    <div class="profile-title">
                        <h1>${S.escapeHTML(profile.username)}</h1>
                        ${actions}
                    </div>

                    <div class="profile-stats">
                        <div>
                            <strong>${Number(stats.posts_count ?? stats.total_posts) || profilePosts.length}</strong>
                            <span>posts</span>
                        </div>

                        <button class="follow-count" id="followersButton">
                            <strong>${Number(stats.followers_count ?? stats.total_followers) || 0}</strong>
                            <span>followers</span>
                        </button>

                        <button class="follow-count" id="followingButton">
                            <strong>${Number(stats.following_count ?? stats.total_following) || 0}</strong>
                            <span>following</span>
                        </button>
                    </div>

                    <div class="profile-bio">
                        ${S.escapeHTML(profile.full_name || '')}${bio}
                    </div>
                </div>
            </div>

            <div class="profile-content-tabs" role="tablist">
                <button
                    id="postsTab"
                    class="profile-content-tab active"
                    role="tab"
                    aria-selected="true"
                >
                    <span>▦</span> POSTS
                    <small>${profilePosts.length}</small>
                </button>

                <button
                    id="reelsTab"
                    class="profile-content-tab"
                    role="tab"
                    aria-selected="false"
                >
                    <span>▷</span> REELS
                    <small>${profileReels.length}</small>
                </button>
            </div>

            <div class="profile-grid" id="profilePosts"></div>
            <div class="profile-grid" id="profileReels" hidden></div>
        `;

        renderPosts();
        renderReels();

        document.getElementById('postsTab').onclick = () => showTab('posts');
        document.getElementById('reelsTab').onclick = () => showTab('reels');

        document.getElementById('followersButton').onclick =
            () => openList('followers');

        document.getElementById('followingButton').onclick =
            () => openList('following');

        if (own) {
            document.getElementById('editProfile').onclick = editProfile;
        }

        S.bindFollow(root);

        showTab('posts');

        document.addEventListener('socio:follow', event => {
            if (String(event.detail.id) !== String(profile.id)) return;

            const count = document.querySelector('#followersButton strong');

            if (count) {
                count.textContent = Math.max(
                    0,
                    Number(count.textContent) +
                    (event.detail.following ? 1 : -1)
                );
            }
        });
    }

    // ==========================================
    // EDIT PROFILE
    // ==========================================

    async function editProfile() {
        const dialog = document.createElement('dialog');
        dialog.className = 'share-dialog';

        dialog.innerHTML = `
            <form method="dialog" class="share-dialog-card" id="editForm">
                <div class="section-heading">
                    <h3>Edit profile</h3>
                    <button class="icon-btn" value="cancel" aria-label="Close">×</button>
                </div>

                <div class="field">
                    <label for="editName">Name</label>
                    <input
                        id="editName"
                        maxlength="100"
                        value="${S.escapeHTML(profile.full_name || '')}"
                    >
                </div>

                <div class="field">
                    <label for="editBio">Bio</label>
                    <textarea id="editBio" maxlength="500">${S.escapeHTML(profile.bio || '')}</textarea>
                </div>

                <div class="field">
                    <label for="editAvatar">Profile photo</label>
                    <input
                        id="editAvatar"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                    >
                </div>

                <button class="btn" type="button" id="saveProfile">
                    Save changes
                </button>
            </form>
        `;

        document.body.append(dialog);

        dialog.addEventListener('close', () => dialog.remove());
        dialog.showModal();

        dialog.querySelector('#saveProfile').onclick = async () => {
            const button = dialog.querySelector('#saveProfile');
            button.disabled = true;

            const body = new FormData();

            body.append(
                'full_name',
                dialog.querySelector('#editName').value.trim()
            );

            body.append(
                'bio',
                dialog.querySelector('#editBio').value.trim()
            );

            const file = dialog.querySelector('#editAvatar').files[0];

            if (file) body.append('profile_image', file);

            try {
                const data = await S.api('/users/profile', {
                    method: 'PUT',
                    body
                });

                localStorage.setItem(
                    'user',
                    JSON.stringify({ ...S.user, ...data.user })
                );

                S.toast('Profile updated.');
                dialog.close();
                location.reload();

            } catch (error) {
                S.toast(error.message, 'error');
                button.disabled = false;
            }
        };
    }

    // ==========================================
    // LOAD PROFILE
    // ==========================================

    async function load() {
        try {
            let data;

            if (targetId && String(targetId) !== String(S.user?.id)) {
                data = await S.api(`/discover/${targetId}`);
            } else {
                const me = await S.api('/users/profile');
                const stats = await S.api(`/users/profile/stats/${me.user.id}`);
                const all = await S.api('/posts/');

                data = {
                    user: me.user,
                    posts: (all.posts || []).filter(
                        post => String(post.user_id) === String(me.user.id)
                    ),
                    stats: stats.stats
                };
            }

            const reelsData = await S.api(`/reels/user/${data.user.id}`);
            profileReels = reelsData.reels || [];

            let stats = data.stats;

            if (!stats) {
                const result = await S.api(
                    `/users/profile/stats/${data.user.id}`
                );

                stats = result.stats;
            }

            render(data, stats);

        } catch (error) {
            root.innerHTML = `
                <div class="section-card empty-state">
                    <h3>Profile unavailable</h3>
                    <p>${S.escapeHTML(error.message)}</p>
                    <a class="btn secondary" href="home.html">Back to home</a>
                </div>
            `;
        }
    }

    load();

})();
function isReelItem(item) {
    return (
        Boolean(item.video_url || item.reel_url) ||
        item.is_reel === true ||
        item.post_type === 'reel' ||
        item.content_type === 'reel' ||
        item.media_type === 'video' ||
        item.type === 'reel'
    );
}