(() => {
    const S = window.Socio;

    if (!S.requireAuth()) return;

    S.shell('Home');

    const root = document.getElementById('pageContent');


    // ==========================================
    // HOME PAGE STRUCTURE
    // ==========================================

    root.innerHTML = `
        <div class="content-grid">

            <section class="feed-column">

                <!-- PAGE HEADING -->
                <div class="page-heading">
                    <div>
                        <span class="eyebrow">YOUR COMMUNITY</span>
                        <h1>Your feed</h1>
                        <p>See what your people have been sharing.</p>
                    </div>

                    <a class="btn" href="create-post.html">
                        ${S.icon('plus')}
                        Create post
                    </a>
                </div>


                <!-- STORIES SECTION -->
                <section class="stories-section">
                    <div class="section-heading">
                        <h2>Stories</h2>
                        <span class="muted small">
                            Disappear after 24 hours
                        </span>
                    </div>

                    <div class="stories-strip" id="storiesStrip">
                        <span class="muted small">
                            Loading stories…
                        </span>
                    </div>
                </section>


                <!-- QUICK POST COMPOSER -->
                <div class="section-card composer-mini">
                    <span id="homeAvatar"></span>

                    <a class="composer-placeholder" href="create-post.html">
                        Share a moment with your people...
                    </a>

                    <div class="composer-actions">
                        <a
                            class="icon-btn"
                            href="create-post.html"
                            aria-label="Create post"
                        >
                            ${S.icon('plus')}
                        </a>
                    </div>
                </div>


                <!-- FEED TABS -->
                <div class="feed-tabs">
                    <button class="feed-tab active" data-feed="following">
                        Following
                    </button>

                    <button class="feed-tab" data-feed="discover">
                        Discover
                    </button>
                </div>


                <!-- FEED CONTENT -->
                <div
                    id="feedStatus"
                    class="muted small"
                    aria-live="polite"
                >
                    Loading your feed…
                </div>

                <div id="feedContainer"></div>

            </section>


            <!-- RIGHT SIDEBAR -->
            <aside class="right-column">

                <!-- ACCOUNT SUMMARY -->
                <section class="section-card">
                    <div class="section-heading">
                        <h3>Your account</h3>
                        <a class="text-link small" href="profile.html">
                            View profile
                        </a>
                    </div>

                    <div id="accountSummary"></div>
                </section>


                <!-- SUGGESTED PEOPLE -->
                <section class="section-card">
                    <div class="section-heading">
                        <h3>People to know</h3>
                        <a class="text-link small" href="explore.html">
                            See all
                        </a>
                    </div>

                    <div id="suggestionsContainer">
                        <span class="muted small">
                            Finding people…
                        </span>
                    </div>
                </section>


                <!-- SOCIO NOTE -->
                <section class="section-card">
                    <span class="eyebrow">A NOTE FROM SOCIO</span>

                    <p
                        class="muted small"
                        style="line-height:1.7;margin:10px 0 0"
                    >
                        A good feed starts with people you choose to follow.
                        Explore new voices and make this space yours.
                    </p>
                </section>

            </aside>

        </div>
    `;


    // ==========================================
    // INITIAL USER DATA
    // ==========================================

    document.getElementById('homeAvatar').innerHTML = S.avatar(
        S.user?.profile_image,
        S.user?.full_name || S.user?.username,
        'sm'
    );

    let activeFeed = 'following';
    let currentUser = null;

    let storyGroups = [];


    // ==========================================
    // LOAD STORIES
    // ==========================================

    
async function loadStories() {
    const strip = document.getElementById('storiesStrip');

    try {
        const d = await S.api('/stories');

        // Only retain users who actually have active stories.
        storyGroups = (d.stories || []).filter(group =>
            Array.isArray(group.stories) && group.stories.length > 0
        );

        strip.innerHTML = `
            <button class="story add" id="addStory" type="button">
                <span class="story-ring">
                    <span>
                        <span class="story-add">＋</span>
                    </span>
                </span>
                <span class="story-name">Add story</span>
            </button>

            ${storyGroups.map(g => `
                <button
                    class="story ${
                        String(g.user_id) === String(S.user?.id)
                            ? 'has-story'
                            : ''
                    }"
                    type="button"
                    data-story-user="${g.user_id}"
                >
                    <span class="story-ring">
                        <span>
                            ${S.avatar(
                                g.profile_image,
                                g.full_name || g.username,
                                ''
                            )}
                        </span>
                    </span>

                    <span class="story-name">
                        ${
                            String(g.user_id) === String(S.user?.id)
                                ? 'Your story'
                                : S.escapeHTML(g.username)
                        }
                    </span>
                </button>
            `).join('')}
        `;

        document.getElementById('addStory').onclick = () => createStory();

        strip.querySelectorAll('[data-story-user]').forEach(button => {
            button.onclick = () => viewStory(button.dataset.storyUser);
        });

    } catch (e) {
        strip.innerHTML = `
            <span class="muted small">
                ${S.escapeHTML(e.message)}
            </span>
        `;
    }
}



    // ==========================================
    // CREATE STORY
    // ==========================================

    function createStory() {
        const dialog = document.createElement('dialog');

        dialog.className = 'share-dialog';

        dialog.innerHTML = `
            <form class="share-dialog-card" id="storyForm">

                <div class="section-heading">
                    <h3>Add to your story</h3>

                    <button
                        class="icon-btn"
                        type="button"
                        data-close
                    >
                        ×
                    </button>
                </div>


                <div class="field">
                    <label for="storyImage">Photo</label>

                    <input
                        id="storyImage"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        required
                    >
                </div>


                <div class="field">
                    <label for="storyCaption">
                        Caption (optional)
                    </label>

                    <input
                        id="storyCaption"
                        maxlength="500"
                        placeholder="Add a thought…"
                    >
                </div>


                <p class="field-hint">
                    Your story will disappear automatically after 24 hours.
                </p>


                <button class="btn" type="submit">
                    Share story
                </button>

            </form>
        `;

        document.body.append(dialog);

        dialog.querySelector('[data-close]').onclick = () => {
            dialog.close();
        };

        dialog.addEventListener('close', () => dialog.remove());


        // STORY FORM SUBMISSION
        dialog.querySelector('form').onsubmit = async e => {
            e.preventDefault();

            const file = dialog.querySelector('#storyImage').files[0];

            if (!file) return;

            if (file.size > 5 * 1024 * 1024) {
                S.toast('Image must be 5 MB or smaller.', 'error');
                return;
            }

            const fd = new FormData();

            fd.append('story_image', file);

            fd.append(
                'caption',
                dialog.querySelector('#storyCaption').value.trim()
            );

            const b = e.submitter;

            b.disabled = true;

            try {
                await S.api('/stories', {
                    method: 'POST',
                    body: fd
                });

                S.toast('Story shared.');

                dialog.close();

                loadStories();

            } catch (err) {
                S.toast(err.message, 'error');

                b.disabled = false;
            }
        };

        dialog.showModal();
    }


    // ==========================================
    // VIEW STORIES
    // ==========================================

    function viewStory(userId) {
        const group = storyGroups.find(
            g => String(g.user_id) === String(userId)
        );

        if (!group) return;

        let index = 0;

        const dialog = document.createElement('dialog');

        dialog.className = 'story-dialog';

        dialog.innerHTML = `
            <div class="story-viewer">

                <div class="story-view-head">
                    <span id="storyOwner"></span>

                    <button
                        class="icon-btn"
                        id="storyClose"
                        aria-label="Close story"
                    >
                        ×
                    </button>
                </div>


                <div
                    class="story-view-media"
                    id="storyViewMedia"
                ></div>


                <div
                    class="story-view-caption"
                    id="storyViewCaption"
                ></div>


                <div class="story-view-controls">
                    <button class="btn ghost" id="storyPrev">
                        Previous
                    </button>

                    <button class="btn" id="storyNext">
                        Next
                    </button>
                </div>

            </div>
        `;

        document.body.append(dialog);


        // DISPLAY CURRENT STORY
        const draw = async () => {
            const story = group.stories[index];

            dialog.querySelector('#storyOwner').innerHTML = `
                ${S.avatar(
                    group.profile_image,
                    group.full_name || group.username,
                    'sm'
                )}

                <strong>
                    @${S.escapeHTML(group.username)}
                </strong>

                <small>
                    ${S.timeAgo(story.created_at)}
                </small>
            `;


            dialog.querySelector('#storyViewMedia').innerHTML = `
                <img
                    src="${S.escapeHTML(S.mediaURL(story.image_url))}"
                    alt="Story by ${S.escapeHTML(group.username)}"
                >
            `;


            dialog.querySelector('#storyViewCaption').textContent =
                story.caption || '';


            dialog.querySelector('#storyPrev').disabled = index === 0;

            dialog.querySelector('#storyNext').textContent =
                index === group.stories.length - 1
                    ? 'Done'
                    : 'Next';


            // REGISTER STORY VIEW
            try {
                await S.api(`/stories/${story.id}/view`, {
                    method: 'POST'
                });
            } catch (_) {}
        };


        // PREVIOUS STORY
        dialog.querySelector('#storyPrev').onclick = () => {
            if (index > 0) {
                index--;
                draw();
            }
        };


        // NEXT STORY
        dialog.querySelector('#storyNext').onclick = () => {
            if (index < group.stories.length - 1) {
                index++;
                draw();
            } else {
                dialog.close();
            }
        };


        // CLOSE STORY
        dialog.querySelector('#storyClose').onclick = () => {
            dialog.close();
        };

        dialog.addEventListener('close', () => dialog.remove());

        dialog.showModal();

        draw();
    }


    // ==========================================
    // LOAD ACCOUNT SUMMARY
    // ==========================================

    async function loadAccount() {
        try {
            const d = await S.api('/users/profile');

            currentUser = d.user;

            document.getElementById('accountSummary').innerHTML = `
                <div class="suggestion-row">

                    ${S.avatar(
                        currentUser.profile_image,
                        currentUser.full_name || currentUser.username
                    )}

                    <div class="suggestion-info">
                        <strong>
                            ${S.escapeHTML(
                                currentUser.full_name || currentUser.username
                            )}
                        </strong>

                        <small>
                            @${S.escapeHTML(currentUser.username)}
                        </small>
                    </div>

                </div>

                <p class="muted small">
                    ${S.escapeHTML(
                        currentUser.bio ||
                        'Add a bio to tell people a little about you.'
                    )}
                </p>
            `;

        } catch (e) {
            document.getElementById('accountSummary').textContent =
                e.message;
        }
    }


    // ==========================================
    // LOAD SUGGESTED PEOPLE
    // ==========================================

    async function loadSuggestions() {
        try {
            const d = await S.api('/discover/suggestions');

            const users = d.users || [];

            document.getElementById('suggestionsContainer').innerHTML = `
                ${
                    users.slice(0, 5).map(u => `
                        <div class="suggestion-row">

                            ${S.avatar(
                                u.profile_image,
                                u.full_name || u.username,
                                'sm'
                            )}

                            <div class="suggestion-info">
                                <strong>
                                    <a href="profile.html?id=${u.id}">
                                        ${S.escapeHTML(
                                            u.full_name || u.username
                                        )}
                                    </a>
                                </strong>

                                <small>
                                    @${S.escapeHTML(u.username)}
                                </small>
                            </div>

                            ${S.followButton(u.id, false)}

                        </div>
                    `).join('') ||

                    '<p class="muted small">You are all caught up. Try searching for people.</p>'
                }
            `;

            S.bindFollow(
                document.getElementById('suggestionsContainer')
            );

        } catch (e) {
            document.getElementById('suggestionsContainer').innerHTML = `
                <span class="muted small">
                    ${S.escapeHTML(e.message)}
                </span>
            `;
        }
    }


    // ==========================================
    // POST CARD TEMPLATE
    // ==========================================

    function postCard(p) {
        const own = String(p.user_id) === String(currentUser?.id);

        const media = p.image_url
            ? `
                <div class="post-media">
                    <img
                        src="${S.escapeHTML(S.mediaURL(p.image_url))}"
                        alt="Post shared by ${S.escapeHTML(p.username)}"
                        loading="lazy"
                    >
                </div>
            `
            : p.caption
                ? `
                    <div class="post-media text-only">
                        ${S.escapeHTML(p.caption)}
                    </div>
                `
                : '';


        return `
            <article class="post-card" data-post-id="${p.id}">

                <!-- POST HEADER -->
                <div class="post-head">

                    <a href="profile.html?id=${p.user_id}">
                        ${S.avatar(
                            p.profile_image,
                            p.full_name || p.username,
                            'sm'
                        )}
                    </a>


                    <div class="post-author">
                        <strong>
                            <a href="profile.html?id=${p.user_id}">
                                ${S.escapeHTML(
                                    p.full_name || p.username
                                )}
                            </a>
                        </strong>

                        <small>
                            @${S.escapeHTML(p.username)}
                            ·
                            ${S.timeAgo(p.created_at)}
                        </small>
                    </div>


                    ${
                        !own && activeFeed === 'discover' && !p.is_following
                            ? S.followButton(p.user_id, false)
                            : ''
                    }


                    <!-- POST MENU -->
                    <div class="post-menu">

                        <button
                            class="icon-btn"
                            data-post-menu
                            aria-label="Post options"
                        >
                            ${S.icon('more')}
                        </button>

                        ${
                            own
                                ? `
                                    <div class="post-menu-pop" hidden>
                                        <button data-delete-post="${p.id}">
                                            Delete post
                                        </button>
                                    </div>
                                `
                                : ''
                        }

                    </div>

                </div>


                <!-- POST MEDIA -->
                ${media}


                <!-- POST ACTIONS -->
                <div class="post-actions">

                    <button
                        class="action-btn ${p.liked_by_user ? 'liked' : ''}"
                        data-like="${p.id}"
                        aria-label="Like post"
                    >
                        ${S.icon('heart')}
                        <span>${Number(p.likes_count) || 0}</span>
                    </button>


                    <button
                        class="action-btn"
                        data-comments="${p.id}"
                    >
                        ${S.icon('comment')}
                        <span>${Number(p.comments_count) || 0}</span>
                    </button>


                    <button
                        class="action-btn"
                        data-share-post="${p.id}"
                        aria-label="Share post"
                    >
                        ${S.icon('send')}
                    </button>


                    <span class="action-spacer"></span>


                    <button
                        class="action-btn ${p.is_saved ? 'liked' : ''}"
                        data-save-post="${p.id}"
                        aria-label="Save post"
                    >
                        ${S.icon('bookmark')}
                    </button>

                </div>


                <!-- POST BODY -->
                <div class="post-body">

                    <div class="like-line">
                        ${Number(p.likes_count) || 0} likes
                    </div>


                    ${
                        p.image_url && p.caption
                            ? `
                                <div class="caption-line">
                                    <strong>
                                        ${S.escapeHTML(p.username)}
                                    </strong>

                                    ${S.escapeHTML(p.caption)}
                                </div>
                            `
                            : ''
                    }


                    <div
                        class="comments-preview"
                        data-comment-preview="${p.id}"
                    >
                        View comments
                    </div>

                </div>


                <!-- COMMENT FORM -->
                <form
                    class="comment-form"
                    data-comment-form="${p.id}"
                >
                    <input
                        name="comment"
                        maxlength="1000"
                        placeholder="Add a comment…"
                        aria-label="Write a comment"
                    >

                    <button type="submit">
                        Post
                    </button>
                </form>

            </article>
        `;
    }


    // ==========================================
    // LOAD FEED
    // ==========================================

    async function loadFeed() {
        const status = document.getElementById('feedStatus');
        const container = document.getElementById('feedContainer');

        status.textContent = 'Loading posts…';

        container.innerHTML = '';

        try {
            const d = await S.api(
                activeFeed === 'following'
                    ? '/posts/feed'
                    : '/posts/'
            );

            const posts = d.posts || [];

            status.textContent = posts.length
                ? `${posts.length} ${posts.length === 1 ? 'post' : 'posts'}`
                : '';


            // EMPTY FEED
            if (!posts.length) {
                container.innerHTML = activeFeed === 'following'
                    ? `
                        <div class="section-card empty-state">

                            <div class="empty-symbol">✦</div>

                            <h3>Your feed is waiting for people</h3>

                            <p>
                                Follow a few accounts to see their posts here,
                                or switch to Discover to explore the whole
                                community.
                            </p>

                            <a class="btn" href="explore.html">
                                Find people
                            </a>

                        </div>
                    `
                    : `
                        <div class="section-card empty-state">

                            <div class="empty-symbol">✧</div>

                            <h3>Nothing has been shared yet</h3>

                            <p>
                                Be the first to share a photo or thought
                                with the community.
                            </p>

                            <a class="btn" href="create-post.html">
                                Create a post
                            </a>

                        </div>
                    `;

                return;
            }


            // RENDER POSTS
            container.innerHTML = posts.map(postCard).join('');

            bindPostActions(container, posts);

        } catch (e) {
            status.textContent = '';

            container.innerHTML = `
                <div class="section-card empty-state">

                    <h3>We couldn't load your feed</h3>

                    <p>
                        ${S.escapeHTML(e.message)}
                    </p>

                    <button class="btn secondary" id="retryFeed">
                        Try again
                    </button>

                </div>
            `;

            document.getElementById('retryFeed').onclick = loadFeed;
        }
    }


    // ==========================================
    // BIND POST ACTIONS
    // ==========================================

    function bindPostActions(container, posts) {

        // --------------------------------------
        // LIKE / UNLIKE POSTS
        // --------------------------------------

        container.querySelectorAll('[data-like]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.dataset.like;

                btn.disabled = true;

                try {
                    const liked = btn.classList.contains('liked');

                    const d = await S.api('/likes', {
                        method: liked ? 'DELETE' : 'POST',
                        body: JSON.stringify({
                            post_id: id
                        })
                    });

                    btn.classList.toggle('liked', d.liked);

                    btn.querySelector('span').textContent = d.likes_count;

                    btn.closest('.post-card')
                        .querySelector('.like-line')
                        .textContent = `${d.likes_count} likes`;

                } catch (e) {
                    S.toast(e.message, 'error');

                } finally {
                    btn.disabled = false;
                }
            });
        });


        // --------------------------------------
        // ADD COMMENTS
        // --------------------------------------

        container.querySelectorAll('[data-comment-form]').forEach(form => {
            form.addEventListener('submit', async ev => {
                ev.preventDefault();

                const input = form.elements.comment;
                const text = input.value.trim();

                if (!text) return;

                const btn = form.querySelector('button');

                btn.disabled = true;

                try {
                    await S.api('/comments', {
                        method: 'POST',
                        body: JSON.stringify({
                            post_id: form.dataset.commentForm,
                            comment_text: text
                        })
                    });

                    input.value = '';

                    const p = posts.find(
                        x => String(x.id) === form.dataset.commentForm
                    );

                    if (p) {
                        p.comments_count =
                            Number(p.comments_count || 0) + 1;
                    }

                    form.closest('.post-card')
                        .querySelector(
                            `[data-comments="${form.dataset.commentForm}"] span`
                        )
                        .textContent = p.comments_count;


                    // LOAD LATEST COMMENT
                    const comments = await S.api(
                        `/comments/post/${form.dataset.commentForm}`
                    );

                    const latest = (comments.comments || []).slice(-1)[0];

                    form.closest('.post-card')
                        .querySelector('.comments-preview')
                        .textContent = latest
                            ? `@${latest.username || 'user'}: ${latest.comment_text}`
                            : 'No comments yet';

                } catch (e) {
                    S.toast(e.message, 'error');

                } finally {
                    btn.disabled = false;
                }
            });
        });


        // --------------------------------------
        // VIEW COMMENTS
        // --------------------------------------

        container.querySelectorAll('[data-comments]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const id = btn.dataset.comments;

                try {
                    const d = await S.api(`/comments/post/${id}`);

                    const rows = d.comments || [];

                    const preview = container.querySelector(
                        `[data-comment-preview="${id}"]`
                    );

                    preview.innerHTML = rows.length
                        ? rows.slice(-3).map(c => `
                            <p>
                                <strong>
                                    ${S.escapeHTML(c.username || 'user')}
                                </strong>

                                ${S.escapeHTML(c.comment_text)}
                            </p>
                        `).join('')
                        : 'No comments yet';

                } catch (e) {
                    S.toast(e.message, 'error');
                }
            });
        });


        // --------------------------------------
        // POST OPTIONS MENU
        // --------------------------------------

        container.querySelectorAll('[data-post-menu]').forEach(btn => {
            btn.addEventListener('click', () => {
                const menu = btn.nextElementSibling;

                if (menu) {
                    menu.hidden = !menu.hidden;
                }
            });
        });


        // --------------------------------------
        // DELETE POSTS
        // --------------------------------------

        container.querySelectorAll('[data-delete-post]').forEach(btn => {
            btn.addEventListener('click', async () => {

                if (!confirm('Delete this post? This cannot be undone.')) {
                    return;
                }

                try {
                    await S.api(
                        `/posts/${btn.dataset.deletePost}`,
                        {
                            method: 'DELETE'
                        }
                    );

                    btn.closest('.post-card').remove();

                    S.toast('Post deleted.');

                } catch (e) {
                    S.toast(e.message, 'error');
                }
            });
        });


        // --------------------------------------
        // SAVE / UNSAVE POSTS
        // --------------------------------------

        container.querySelectorAll('[data-save-post]').forEach(btn => {
            btn.addEventListener('click', async () => {
                const saved = btn.classList.contains('liked');

                try {
                    await S.api('/saved', {
                        method: saved ? 'DELETE' : 'POST',
                        body: JSON.stringify({
                            post_id: btn.dataset.savePost
                        })
                    });

                    btn.classList.toggle('liked', !saved);

                    S.toast(
                        saved
                            ? 'Removed from saved posts.'
                            : 'Post saved.'
                    );

                } catch (e) {
                    S.toast(e.message, 'error');
                }
            });
        });


        // --------------------------------------
        // SHARE POSTS
        // --------------------------------------

        container.querySelectorAll('[data-share-post]').forEach(btn => {
            btn.addEventListener('click', async () => {

                const url = `${location.origin}${location.pathname.replace(
                    /pages\/home\.html$/,
                    'pages/home.html'
                )}#post-${btn.dataset.sharePost}`;

                try {
                    if (navigator.share) {
                        await navigator.share({
                            title: 'A post on Socio',
                            url
                        });

                    } else {
                        await navigator.clipboard.writeText(url);

                        S.toast('Post link copied.');
                    }

                } catch (e) {
                    if (e.name !== 'AbortError') {
                        S.toast('Could not share this post.', 'error');
                    }
                }
            });
        });


        // --------------------------------------
        // FOLLOW USERS
        // --------------------------------------

        S.bindFollow(container);
    }


    // ==========================================
    // FEED TAB SWITCHING
    // ==========================================

    document.querySelectorAll('[data-feed]').forEach(btn => {
        btn.addEventListener('click', () => {

            if (activeFeed === btn.dataset.feed) return;

            activeFeed = btn.dataset.feed;

            document.querySelectorAll('[data-feed]').forEach(b => {
                b.classList.toggle('active', b === btn);
            });

            loadFeed();
        });
    });


    // ==========================================
    // INITIALIZE HOME PAGE
    // ==========================================

    (async () => {
        await loadAccount();

        await Promise.all([
            loadSuggestions(),
            loadStories(),
            loadFeed()
        ]);
    })();

})();