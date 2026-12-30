(() => {
    const S = window.Socio;

    if (!S.requireAuth()) return;

    S.shell('Saved posts');

    const root = document.getElementById('pageContent');

    // ==========================================
    // INITIAL PAGE LAYOUT
    // ==========================================

    root.innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">JUST FOR YOU</span>
                <h1>Saved posts</h1>
                <p>Keep the posts you want to come back to.</p>
            </div>
        </div>

        <div id="savedGrid" class="profile-grid">
            <p class="muted">Loading saved posts…</p>
        </div>
    `;

    // ==========================================
    // LOAD SAVED POSTS
    // ==========================================

    async function load() {
        const grid = document.getElementById('savedGrid');

        try {
            const d = await S.api('/saved');

            const posts = d.posts || [];

            // ==========================================
            // RENDER SAVED POSTS
            // ==========================================

            grid.innerHTML = posts.map(p => `
                <div class="profile-tile" data-saved="${p.id}">

                    ${p.image_url ? `
                        <img
                            src="${S.escapeHTML(S.mediaURL(p.image_url))}"
                            alt="Saved post by ${S.escapeHTML(p.username)}"
                            loading="lazy"
                        >
                    ` : `
                        <div style="padding:18px;color:#e9e9f4">
                            ${S.escapeHTML(p.caption || 'Post')}
                        </div>
                    `}

                    <span class="tile-stats">
                        <button
                            class="btn secondary"
                            data-unsave="${p.id}"
                        >
                            Remove saved
                        </button>
                    </span>

                </div>
            `).join('') || `
                <div class="empty-state" style="grid-column:1/-1">

                    <div class="empty-symbol">⌑</div>

                    <h3>No saved posts yet</h3>

                    <p>
                        Tap the bookmark on a post to keep it here.
                    </p>

                    <a class="btn" href="explore.html">
                        Explore posts
                    </a>

                </div>
            `;

            // ==========================================
            // REMOVE SAVED POST
            // ==========================================

            grid.querySelectorAll('[data-unsave]').forEach(b => {
                b.onclick = async () => {
                    try {
                        await S.api('/saved', {
                            method: 'DELETE',
                            body: JSON.stringify({
                                post_id: b.dataset.unsave
                            })
                        });

                        b.closest('[data-saved]').remove();

                        if (!grid.children.length) {
                            load();
                        }

                    } catch (e) {
                        S.toast(e.message, 'error');
                    }
                };
            });

        } catch (e) {

            // ==========================================
            // ERROR HANDLING
            // ==========================================

            grid.innerHTML = `
                <p class="muted">
                    ${S.escapeHTML(e.message)}
                </p>
            `;
        }
    }

    // ==========================================
    // INITIAL LOAD
    // ==========================================

    load();

})();