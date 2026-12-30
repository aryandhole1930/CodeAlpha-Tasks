(() => {
    const S = window.Socio;

    if (!S.requireAuth()) return;

    S.shell('Explore');

    const root = document.getElementById('pageContent');

    root.innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">FIND YOUR PEOPLE</span>
                <h1>Explore</h1>
                <p>Discover people and moments from across Socio.</p>
            </div>
        </div>

        <div class="section-card" style="margin-bottom:20px">
            <div class="search-wrap">
                ${S.icon('search')}
                <input
                    class="search-input"
                    id="peopleSearch"
                    placeholder="Search people by name or username…"
                    autocomplete="off"
                >
            </div>

            <div class="section-heading" style="margin-top:18px">
                <h3 id="peopleHeading">People you may like</h3>
            </div>

            <div id="searchResults" class="user-list">
                <p class="muted small">Finding people…</p>
            </div>
        </div>

        <div class="section-heading">
            <h2>Discover posts</h2>
            <span class="muted small" id="postCount"></span>
        </div>

        <div id="explorePosts" class="profile-grid"></div>
    `;

    const search = document.getElementById('peopleSearch');
    const results = document.getElementById('searchResults');

    let timer;


    // LOAD SUGGESTED PEOPLE
    async function loadSuggested() {
        try {
            const d = await S.api('/discover/suggestions');

            renderUsers(d.users || []);

        } catch (e) {
            results.innerHTML = `
                <p class="muted small">
                    ${S.escapeHTML(e.message)}
                </p>
            `;
        }
    }


    // RENDER USER RESULTS
    function renderUsers(users) {
        results.innerHTML = users.map(u => `
            <div class="user-row">

                ${S.avatar(
                    u.profile_image,
                    u.full_name || u.username
                )}

                <div class="user-row-info">
                    <strong>
                        <a href="profile.html?id=${u.id}">
                            ${S.escapeHTML(u.full_name || u.username)}
                        </a>
                    </strong>

                    <small>
                        @${S.escapeHTML(u.username)}
                        ·
                        ${Number(u.followers_count) || 0} followers
                    </small>
                </div>

                ${S.followButton(u.id, u.is_following)}

            </div>
        `).join('') || `
            <p class="muted small">No accounts found.</p>
        `;

        S.bindFollow(results);
    }


    // PEOPLE SEARCH
    loadSuggested();

    search.addEventListener('input', () => {
        clearTimeout(timer);

        const q = search.value.trim();

        if (q.length < 2) {
            document.getElementById('peopleHeading').textContent =
                'People you may like';

            loadSuggested();
            return;
        }

        document.getElementById('peopleHeading').textContent =
            'Search results';

        results.innerHTML = `
            <p class="muted small">Searching…</p>
        `;

        timer = setTimeout(async () => {
            try {
                const d = await S.api(
                    `/discover/search?q=${encodeURIComponent(q)}`
                );

                renderUsers(d.users || []);

            } catch (e) {
                results.innerHTML = `
                    <p class="muted small">
                        ${S.escapeHTML(e.message)}
                    </p>
                `;
            }
        }, 250);
    });


    // LOAD EXPLORE POSTS
    async function load() {
        const el = document.getElementById('explorePosts');

        try {
            const d = await S.api('/posts/');
            const posts = d.posts || [];

            document.getElementById('postCount').textContent =
                `${posts.length} posts`;

            el.innerHTML = posts
                .filter(p => p.image_url)
                .map(p => `
                    <a
                        class="profile-tile"
                        href="profile.html?id=${p.user_id}"
                        title="Post by @${S.escapeHTML(p.username)}"
                    >
                        <img
                            src="${S.escapeHTML(S.mediaURL(p.image_url))}"
                            alt="Post by ${S.escapeHTML(p.username)}"
                            loading="lazy"
                        >

                        <span class="tile-stats">
                            ♥ ${Number(p.likes_count) || 0}
                        </span>
                    </a>
                `)
                .join('') || `
                    <div
                        class="empty-state"
                        style="grid-column:1/-1"
                    >
                        <h3>No photos to explore yet</h3>
                        <p>
                            When people share photos, they will appear here.
                        </p>
                    </div>
                `;

        } catch (e) {
            el.innerHTML = `
                <p class="muted">
                    ${S.escapeHTML(e.message)}
                </p>
            `;
        }
    }

    load();

})();