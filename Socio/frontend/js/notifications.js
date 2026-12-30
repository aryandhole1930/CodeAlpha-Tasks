(() => {
    const S = window.Socio;

    if (!S.requireAuth()) return;

    S.shell('Activity');

    const root = document.getElementById('pageContent');

    // ==========================================
    // INITIAL PAGE LAYOUT
    // ==========================================

    root.innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">WHAT'S HAPPENING</span>
                <h1>Activity</h1>
                <p>Keep up with the people connecting with you.</p>
            </div>
        </div>

        <section class="section-card" id="notificationsList">
            <div class="muted">Loading activity…</div>
        </section>
    `;

    // ==========================================
    // NOTIFICATION MESSAGE
    // ==========================================

    const text = n => {
        const name = `
            <strong>@${S.escapeHTML(n.sender_username)}</strong>
        `;

        if (n.notification_type === 'follow') {
            return `${name} started following you.`;
        }

        if (n.notification_type === 'like') {
            return `${name} liked your ${n.reel_id ? 'reel' : 'post'}.`;
        }

        if (n.notification_type === 'comment') {
            return `${name} commented on your post.`;
        }

        return `${name} interacted with you.`;
    };

    // ==========================================
    // LOAD NOTIFICATIONS
    // ==========================================

    async function load() {
        const box = document.getElementById('notificationsList');

        try {
            const d = await S.api('/notifications');
            const rows = d.notifications || [];

            box.innerHTML = rows.map(n => `
                <div
                    class="notification-row ${n.is_read ? '' : 'unread'}"
                    data-notification="${n.id}"
                >
                    ${S.avatar(
                        n.sender_profile_image,
                        n.sender_full_name || n.sender_username,
                        'sm'
                    )}

                    <div class="notification-copy">
                        ${text(n)}

                        <small>
                            ${S.timeAgo(n.created_at)} ago
                        </small>
                    </div>

                    <div class="notification-actions">
                        ${!n.is_read ? `
                            <button
                                class="follow-btn"
                                data-read="${n.id}"
                            >
                                Mark read
                            </button>
                        ` : ''}

                        <button
                            class="icon-btn"
                            data-remove="${n.id}"
                            aria-label="Remove notification"
                        >
                            ×
                        </button>
                    </div>
                </div>
            `).join('') || `
                <div class="empty-state">
                    <div class="empty-symbol">✧</div>

                    <h3>You are all caught up</h3>

                    <p>
                        When someone follows you, likes a post or comments,
                        you will see it here.
                    </p>
                </div>
            `;

            // ==========================================
            // MARK NOTIFICATION AS READ
            // ==========================================

            box.querySelectorAll('[data-read]').forEach(b => {
                b.onclick = async () => {
                    try {
                        await S.api(
                            `/notifications/${b.dataset.read}/read`,
                            {
                                method: 'PUT'
                            }
                        );

                        load();

                    } catch (e) {
                        S.toast(e.message, 'error');
                    }
                };
            });

            // ==========================================
            // REMOVE NOTIFICATION
            // ==========================================

            box.querySelectorAll('[data-remove]').forEach(b => {
                b.onclick = async () => {
                    try {
                        await S.api(
                            `/notifications/${b.dataset.remove}`,
                            {
                                method: 'DELETE'
                            }
                        );

                        b.closest('.notification-row').remove();

                    } catch (e) {
                        S.toast(e.message, 'error');
                    }
                };
            });

        } catch (e) {
            box.innerHTML = `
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