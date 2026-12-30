(() => {
    const S = window.Socio;

    if (!S.requireAuth()) return;

    S.shell('Messages');

    const root = document.getElementById('pageContent');


    // ==========================================
    // MESSAGES PAGE STRUCTURE
    // ==========================================

    root.innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">PRIVATE CONVERSATIONS</span>
                <h1>Messages</h1>
                <p>Keep the conversation going.</p>
            </div>
        </div>


        <div class="messages-layout" id="messagesLayout">

            <!-- INBOX SIDEBAR -->
            <aside class="inbox-panel">

                <div class="inbox-head">
                    <h2>Inbox</h2>

                    <input
                        class="inbox-search"
                        id="inboxSearch"
                        placeholder="Find someone to message…"
                    >
                </div>


                <div class="conversation-list" id="conversationList">
                    <p class="muted small" style="padding:18px">
                        Loading conversations…
                    </p>
                </div>


                <div
                    id="searchPeople"
                    class="conversation-list"
                ></div>

            </aside>


            <!-- CHAT PANEL -->
            <section class="chat-panel" id="chatPanel">

                <div class="chat-empty">
                    <div>
                        <div style="font-size:35px;margin-bottom:12px">
                            ✉
                        </div>

                        <h3 style="color:#e8eaf2">
                            Your messages, all in one place
                        </h3>

                        <p>
                            Select a conversation or find someone to start chatting.
                        </p>
                    </div>
                </div>

            </section>

        </div>
    `;


    // ==========================================
    // DOM ELEMENTS AND VARIABLES
    // ==========================================

    const layout = document.getElementById('messagesLayout');
    const list = document.getElementById('conversationList');
    const search = document.getElementById('inboxSearch');
    const searchPeople = document.getElementById('searchPeople');
    const chat = document.getElementById('chatPanel');

    let activeId = null;
    let activeUser = null;
    let poll = null;
    let known = [];


    // ==========================================
    // CONVERSATION PREVIEW
    // ==========================================

    function preview(c) {
        return c.reel_id
            ? 'Shared a reel'
            : (c.message_text || 'Start a conversation');
    }


    // ==========================================
    // RENDER CONVERSATIONS
    // ==========================================

    function renderConversations(rows) {
        known = rows;

        list.innerHTML = rows.map(c => `
            <button
                class="conversation-item ${
                    String(activeId) === String(c.user_id)
                        ? 'active'
                        : ''
                }"
                data-chat-user="${c.user_id}"
            >

                ${S.avatar(
                    c.profile_image,
                    c.full_name || c.username,
                    'sm'
                )}

                <span class="conversation-copy">

                    <strong>
                        ${S.escapeHTML(c.full_name || c.username)}
                    </strong>

                    <small>
                        ${S.escapeHTML(preview(c))}
                    </small>

                </span>

                ${
                    Number(c.unread_count) > 0
                        ? '<span class="unread-dot"></span>'
                        : ''
                }

            </button>
        `).join('') || `
            <p class="muted small" style="padding:18px">
                No conversations yet. Search for someone above to say hello.
            </p>
        `;


        list.querySelectorAll('[data-chat-user]').forEach(b => {
            b.onclick = () => {
                openChat(
                    rows.find(x => String(x.user_id) === b.dataset.chatUser)
                );
            };
        });
    }


    // ==========================================
    // LOAD CONVERSATIONS
    // ==========================================

    async function loadConversations() {
        try {
            const d = await S.api('/messages');

            renderConversations(d.conversations || []);

        } catch (e) {
            list.innerHTML = `
                <p class="muted small" style="padding:18px">
                    ${S.escapeHTML(e.message)}
                </p>
            `;
        }
    }


    // ==========================================
    // CHAT HEADER
    // ==========================================

    function drawChatHeader() {
        return `
            <div class="chat-head">

                <button
                    class="icon-btn chat-back"
                    id="chatBack"
                    aria-label="Back to inbox"
                    style="display:none"
                >
                    ←
                </button>


                ${S.avatar(
                    activeUser.profile_image,
                    activeUser.full_name || activeUser.username,
                    'sm'
                )}


                <div>
                    <strong>
                        ${S.escapeHTML(
                            activeUser.full_name || activeUser.username
                        )}
                    </strong>

                    <small>
                        @${S.escapeHTML(activeUser.username)}
                    </small>
                </div>


                <a
                    class="text-link small"
                    style="margin-left:auto"
                    href="profile.html?id=${
                        activeUser.user_id || activeUser.id
                    }"
                >
                    View profile
                </a>

            </div>
        `;
    }


    // ==========================================
    // RENDER MESSAGES
    // ==========================================

    function renderMessages(rows) {
        const body = document.getElementById('messageList');

        if (!body) return;

        const wasAtBottom =
            body.scrollHeight - body.scrollTop - body.clientHeight < 90;


        body.innerHTML = rows.map(m => `
            <div class="message-bubble ${
                String(m.sender_id) === String(S.user?.id)
                    ? 'mine'
                    : ''
            }">

                ${
                    m.reel_id
                        ? `
                            <div class="notice">
                                ↗ Shared a reel

                                ${
                                    m.reel_caption
                                        ? `<br>${S.escapeHTML(m.reel_caption)}`
                                        : ''
                                }

                                ${
                                    m.reel_video_url
                                        ? `
                                            <br>
                                            <a
                                                class="text-link"
                                                href="${S.escapeHTML(
                                                    S.mediaURL(m.reel_video_url)
                                                )}"
                                                target="_blank"
                                                rel="noopener"
                                            >
                                                Watch reel
                                            </a>
                                        `
                                        : ''
                                }

                            </div>
                        `
                        : S.escapeHTML(m.message_text || '')
                }


                <span class="message-time">

                    ${
                        new Date(m.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                        })
                    }

                    ${
                        String(m.sender_id) === String(S.user?.id) &&
                        m.is_read
                            ? ' · Seen'
                            : ''
                    }

                </span>

            </div>
        `).join('') || `
            <div class="chat-empty">
                <p>No messages yet. Say hello.</p>
            </div>
        `;


        if (wasAtBottom) {
            body.scrollTop = body.scrollHeight;
        }
    }


    // ==========================================
    // LOAD MESSAGES
    // ==========================================

    async function loadMessages() {
        if (!activeUser) return;

        try {
            const d = await S.api(
                `/messages/${activeUser.user_id || activeUser.id}`
            );

            renderMessages(d.messages || []);

            if (!document.hidden) {
                loadConversations();
            }

        } catch (e) {
            S.toast(e.message, 'error');
        }
    }


    // ==========================================
    // OPEN CHAT
    // ==========================================

    async function openChat(person) {
        if (!person) return;

        activeUser = person;
        activeId = person.user_id || person.id;

        layout.classList.add('chat-open');


        chat.innerHTML = `
            ${drawChatHeader()}


            <!-- MESSAGE HISTORY -->
            <div class="message-list" id="messageList">
                <p class="muted small">
                    Loading messages…
                </p>
            </div>


            <!-- MESSAGE COMPOSER -->
            <form class="message-composer" id="messageForm">

                <button
                    type="button"
                    class="icon-btn"
                    id="shareReelInChat"
                    aria-label="Share a reel"
                >
                    ▷
                </button>


                <input
                    id="messageInput"
                    maxlength="2000"
                    placeholder="Write a message…"
                    autocomplete="off"
                    aria-label="Write a message"
                >


                <button
                    type="submit"
                    aria-label="Send message"
                >
                    ➤
                </button>

            </form>
        `;


        // --------------------------------------
        // BACK TO INBOX
        // --------------------------------------

        document.getElementById('chatBack').onclick = () => {
            layout.classList.remove('chat-open');

            activeId = null;
            activeUser = null;

            clearInterval(poll);
        };


        // --------------------------------------
        // SHARE REEL IN CHAT
        // --------------------------------------

        document.getElementById('shareReelInChat').onclick = async () => {
            try {
                const data = await S.api('/reels');

                const reels = data.reels || [];

                const dialog = document.createElement('dialog');

                dialog.className = 'share-dialog';

                dialog.innerHTML = `
                    <div class="share-dialog-card">

                        <div class="section-heading">
                            <h3>Share a reel</h3>

                            <button
                                class="icon-btn"
                                aria-label="Close"
                            >
                                ×
                            </button>
                        </div>


                        <div
                            class="user-list"
                            id="chatReelChoices"
                        ></div>

                    </div>
                `;


                const choices = dialog.querySelector('#chatReelChoices');


                // REEL OPTIONS
                choices.innerHTML = reels.map(r => `
                    <div class="user-row">

                        <div class="user-row-info">
                            <strong>
                                @${S.escapeHTML(r.username)}
                            </strong>

                            <small>
                                ${S.escapeHTML(r.caption || 'Reel')}
                            </small>
                        </div>


                        <button
                            class="btn secondary"
                            data-chat-reel="${r.id}"
                        >
                            Send
                        </button>

                    </div>
                `).join('') || `
                    <p class="muted small">
                        No reels are available yet.
                    </p>
                `;


                // CLOSE DIALOG
                dialog.querySelector('.icon-btn').onclick = () => {
                    dialog.close();
                };

                dialog.addEventListener('close', () => dialog.remove());


                // SEND SELECTED REEL
                choices.querySelectorAll('[data-chat-reel]').forEach(b => {
                    b.onclick = async () => {
                        b.disabled = true;

                        try {
                            await S.api('/messages', {
                                method: 'POST',
                                body: JSON.stringify({
                                    recipient_id: activeId,
                                    reel_id: b.dataset.chatReel
                                })
                            });

                            dialog.close();

                            await loadMessages();

                            S.toast('Reel sent.');

                        } catch (err) {
                            S.toast(err.message, 'error');

                            b.disabled = false;
                        }
                    };
                });


                document.body.append(dialog);

                dialog.showModal();

            } catch (err) {
                S.toast(err.message, 'error');
            }
        };


        // --------------------------------------
        // SEND MESSAGE
        // --------------------------------------

        document.getElementById('messageForm').onsubmit = async e => {
            e.preventDefault();

            const input = document.getElementById('messageInput');

            const message = input.value.trim();

            if (!message) return;

            const button = e.submitter;

            button.disabled = true;

            try {
                await S.api('/messages', {
                    method: 'POST',
                    body: JSON.stringify({
                        recipient_id: activeId,
                        message_text: message
                    })
                });

                input.value = '';

                await loadMessages();

            } catch (err) {
                S.toast(err.message, 'error');

            } finally {
                button.disabled = false;

                input.focus();
            }
        };


        // LOAD CHAT AND START POLLING
        await loadMessages();

        clearInterval(poll);

        poll = setInterval(() => {
            if (activeUser && !document.hidden) {
                loadMessages();
            }
        }, 5000);

        loadConversations();
    }


    // ==========================================
    // SEARCH PEOPLE
    // ==========================================

    let searchTimer;

    search.addEventListener('input', () => {
        clearTimeout(searchTimer);

        const q = search.value.trim();


        if (q.length < 2) {
            searchPeople.innerHTML = '';
            return;
        }


        searchPeople.innerHTML = `
            <p class="muted small" style="padding:10px 18px">
                Searching…
            </p>
        `;


        searchTimer = setTimeout(async () => {
            try {
                const d = await S.api(
                    `/discover/search?q=${encodeURIComponent(q)}`
                );


                searchPeople.innerHTML = (d.users || []).map(u => `
                    <button
                        class="conversation-item"
                        data-person="${u.id}"
                    >

                        ${S.avatar(
                            u.profile_image,
                            u.full_name || u.username,
                            'sm'
                        )}


                        <span class="conversation-copy">

                            <strong>
                                ${S.escapeHTML(
                                    u.full_name || u.username
                                )}
                            </strong>

                            <small>
                                @${S.escapeHTML(u.username)}
                            </small>

                        </span>


                        <span class="text-link small">
                            Message
                        </span>

                    </button>
                `).join('') || `
                    <p class="muted small" style="padding:12px 18px">
                        No accounts found.
                    </p>
                `;


                // OPEN CHAT WITH SEARCHED PERSON
                searchPeople.querySelectorAll('[data-person]').forEach(b => {
                    b.onclick = () => {
                        const u = d.users.find(
                            x => String(x.id) === b.dataset.person
                        );

                        openChat({
                            ...u,
                            user_id: u.id
                        });

                        search.value = '';

                        searchPeople.innerHTML = '';
                    };
                });

            } catch (e) {
                searchPeople.innerHTML = `
                    <p class="muted small">
                        ${S.escapeHTML(e.message)}
                    </p>
                `;
            }

        }, 250);
    });


    // ==========================================
    // INITIALIZE MESSAGES PAGE
    // ==========================================

    loadConversations();


    // OPEN CHAT FROM URL PARAMETER
    const to = new URLSearchParams(location.search).get('to');

    if (to) {
        (async () => {
            try {
                const d = await S.api(`/discover/${to}`);

                openChat({
                    ...d.user,
                    user_id: d.user.id
                });

            } catch (e) {
                S.toast(e.message, 'error');
            }
        })();
    }

})();