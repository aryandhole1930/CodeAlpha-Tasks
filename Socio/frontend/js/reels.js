
(() => {
    const S = window.Socio;

    if (!S.requireAuth()) return;

    S.shell('Reels');

    const root = document.getElementById('pageContent');

    root.innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">SHORT VIDEOS</span>
                <h1>Reels</h1>
                <p>Quick moments from across the Socio community.</p>
            </div>

            <button class="btn" id="openReelUpload">
                ＋ Create reel
            </button>
        </div>

        <div class="reels-layout">
            <section class="reel-stage" id="reelStage">
                <div class="muted">Loading reels…</div>
            </section>

            <aside class="section-card reel-upload">
                <span class="eyebrow">MAKE SOMETHING</span>
                <h3>Share a reel</h3>

                <p>
                    Upload a short vertical video. Your reel will be
                    available in the community feed and can be shared
                    directly in messages.
                </p>

                <button class="btn secondary" id="openReelUpload2">
                    Upload video
                </button>

                <p class="small">MP4, WebM or MOV · up to 50 MB</p>

                <div class="divider"></div>

                <p class="muted small">
                    Tip: vertical 9:16 videos work best in the reel viewer.
                    Keep videos concise and add a caption.
                </p>
            </aside>
        </div>
    `;

    // ==========================================
    // UPLOAD DIALOG
    // ==========================================

    function uploadDialog() {
        const dialog = document.createElement('dialog');

        dialog.className = 'share-dialog';

        dialog.innerHTML = `
            <form class="share-dialog-card" id="reelForm">
                <div class="section-heading">
                    <h3>New reel</h3>
                    <button class="icon-btn" type="button" data-close>×</button>
                </div>

                <div class="field">
                    <label for="reelFile">Video file</label>
                    <input
                        id="reelFile"
                        type="file"
                        accept="video/mp4,video/webm,video/quicktime"
                        required
                    >
                </div>

                <div class="field">
                    <label for="reelCaption">Caption</label>
                    <textarea
                        id="reelCaption"
                        maxlength="2200"
                        placeholder="Add a caption…"
                    ></textarea>
                </div>

                <p class="field-hint">Maximum file size: 50 MB.</p>

                <button class="btn" type="submit">Publish reel</button>
            </form>
        `;

        document.body.append(dialog);

        dialog.querySelector('[data-close]').onclick = () => dialog.close();

        dialog.addEventListener('close', () => dialog.remove());

        dialog.querySelector('form').onsubmit = async e => {
            e.preventDefault();

            const file = dialog.querySelector('#reelFile').files[0];

            if (!file) return;

            if (file.size > 50 * 1024 * 1024) {
                S.toast('Videos must be 50 MB or smaller.', 'error');
                return;
            }

            const button = e.submitter;
            button.disabled = true;
            button.textContent = 'Uploading…';

            const fd = new FormData();
            fd.append('reel_video', file);
            fd.append(
                'caption',
                dialog.querySelector('#reelCaption').value.trim()
            );

            try {
                await S.api('/reels', {
                    method: 'POST',
                    body: fd
                });

                S.toast('Your reel is live.');
                dialog.close();
                await load();

            } catch (err) {
                S.toast(err.message, 'error');
                button.disabled = false;
                button.textContent = 'Publish reel';
            }
        };

        dialog.showModal();
    }

    document.getElementById('openReelUpload').onclick = uploadDialog;
    document.getElementById('openReelUpload2').onclick = uploadDialog;

    // ==========================================
    // EMPTY STATE
    // ==========================================

    function showEmptyState() {
        const stage = document.getElementById('reelStage');

        stage.innerHTML = `
            <div class="section-card empty-state reels-empty-state">
                <div class="empty-symbol">▷</div>

                <h3>No reels yet</h3>

                <p>
                    Short videos shared by you and the people you follow
                    will appear here.
                </p>

                <button class="btn" id="firstReel">
                    ＋ Create your first reel
                </button>
            </div>
        `;

        stage.querySelector('#firstReel').onclick = uploadDialog;
    }

    // ==========================================
    // LOAD REELS
    // ==========================================

    async function load() {
        const stage = document.getElementById('reelStage');

        stage.innerHTML = '<div class="muted">Loading reels…</div>';

        try {
            const response = await S.api('/reels');

            const reels = Array.isArray(response.reels)
                ? response.reels
                : [];

            if (reels.length === 0) {
                showEmptyState();
                return;
            }

            stage.innerHTML = reels.map(r => `
                <article class="reel-card" data-reel="${r.id}">
                    <video
                        src="${S.escapeHTML(S.mediaURL(r.video_url))}"
                        playsinline
                        loop
                        muted
                        preload="metadata"
                        controls
                    ></video>

                    <div class="reel-shade"></div>

                    <div class="reel-meta">
                        <strong>@${S.escapeHTML(r.username)}</strong>
                        <p>${S.escapeHTML(r.caption || '')}</p>
                    </div>

                    <div class="reel-actions">
                        <button
                            class="reel-action ${r.liked_by_user ? 'liked' : ''}"
                            data-reel-like="${r.id}"
                            aria-label="Like reel"
                        >
                            ${S.icon('heart')}
                            <small>${Number(r.likes_count) || 0}</small>
                        </button>

                        <button
                            class="reel-action"
                            data-reel-share="${r.id}"
                            aria-label="Send reel"
                        >
                            ${S.icon('send')}
                        </button>

                        ${String(r.user_id) === String(S.user?.id) ? `
                            <button
                                class="reel-action"
                                data-reel-delete="${r.id}"
                                aria-label="Delete reel"
                            >×</button>
                        ` : ''}
                    </div>
                </article>
            `).join('');

            // LIKE
            stage.querySelectorAll('[data-reel-like]').forEach(button => {
                button.onclick = async () => {
                    try {
                        const result = await S.api(
                            `/reels/${button.dataset.reelLike}/like`,
                            { method: 'POST' }
                        );

                        button.classList.toggle('liked', result.liked);
                        button.querySelector('small').textContent =
                            result.likes_count;

                    } catch (err) {
                        S.toast(err.message, 'error');
                    }
                };
            });

            // SHARE
            stage.querySelectorAll('[data-reel-share]').forEach(button => {
                button.onclick = () => {
                    S.shareReel(button.dataset.reelShare);
                };
            });

            // DELETE
            stage.querySelectorAll('[data-reel-delete]').forEach(button => {
                button.onclick = async () => {
                    if (!confirm('Delete this reel?')) return;

                    try {
                        await S.api(
                            `/reels/${button.dataset.reelDelete}`,
                            { method: 'DELETE' }
                        );

                        button.closest('.reel-card').remove();

                        if (!stage.querySelector('.reel-card')) {
                            showEmptyState();
                        }

                        S.toast('Reel deleted.');

                    } catch (err) {
                        S.toast(err.message, 'error');
                    }
                };
            });

            // AUTOMATIC VIDEO PLAY / PAUSE
            if ('IntersectionObserver' in window) {
                const observer = new IntersectionObserver(entries => {
                    entries.forEach(entry => {
                        const video = entry.target;

                        if (entry.isIntersecting) {
                            video.play().catch(() => {});
                        } else {
                            video.pause();
                        }
                    });
                }, { threshold: 0.65 });

                stage.querySelectorAll('video').forEach(video => {
                    observer.observe(video);
                });
            }

        } catch (err) {
            stage.innerHTML = `
                <div class="section-card empty-state">
                    <div class="empty-symbol">!</div>
                    <h3>Reels couldn't load</h3>
                    <p>
                        We couldn't connect to the reels service.
                        Please try again.
                    </p>
                    <button class="btn secondary" id="retryReels">
                        Try again
                    </button>
                </div>
            `;

            stage.querySelector('#retryReels').onclick = load;
            console.error('Reels loading error:', err);
        }
    }

    load();

})();
