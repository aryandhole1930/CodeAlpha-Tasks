(() => {
    const S = window.Socio;

    if (!S.requireAuth()) return;

    S.shell('Create a post');

    const root = document.getElementById('pageContent');

    root.innerHTML = `
        <div class="page-heading">
            <div>
                <span class="eyebrow">SHARE A MOMENT</span>
                <h1>Create something</h1>
                <p>Let your people see what you have been up to.</p>
            </div>
        </div>

        <form class="section-card form-card" id="postForm">

            <!-- PHOTO UPLOAD -->
            <div class="field">
                <label for="postImage">Photo</label>

                <label class="upload-drop" for="postImage" id="uploadDrop">
                    <input
                        id="postImage"
                        name="post_image"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                    >

                    <div id="uploadPrompt">
                        <div class="upload-icon">＋</div>
                        <strong>Choose a photo</strong>
                        <p class="muted small">
                            JPG, PNG or WEBP · up to 5 MB
                        </p>
                    </div>
                </label>
            </div>


            <!-- CAPTION -->
            <div class="field">
                <label for="caption">Caption</label>

                <textarea
                    id="caption"
                    name="caption"
                    maxlength="2200"
                    placeholder="Write a caption…"
                ></textarea>

                <span class="field-hint">
                    A photo or a caption is required.
                </span>
            </div>


            <!-- POST VISIBILITY NOTICE -->
            <div class="notice" style="margin-bottom:18px">
                Your post will be visible in the Discover feed.
                People who follow you will also see it in their Following feed.
            </div>


            <!-- PUBLISH BUTTON -->
            <button
                class="btn"
                type="submit"
                id="publishButton"
            >
                Share post
            </button>

            <span
                class="muted small"
                id="postStatus"
                style="margin-left:12px"
            ></span>

        </form>
    `;


    // DOM ELEMENTS
    const input = document.getElementById('postImage');
    const drop = document.getElementById('uploadDrop');
    const prompt = document.getElementById('uploadPrompt');

    let previewUrl = null;


    // IMAGE UPLOAD AND PREVIEW
    input.addEventListener('change', () => {
        const file = input.files[0];

        if (!file) return;

        if (!file.type.startsWith('image/')) {
            S.toast('Choose an image file.', 'error');
            input.value = '';
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            S.toast('Images must be 5 MB or smaller.', 'error');
            input.value = '';
            return;
        }

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }

        previewUrl = URL.createObjectURL(file);

        prompt.innerHTML = `
            <img
                src="${previewUrl}"
                alt="Selected photo preview"
            >

            <p class="muted small">
                Click to choose a different photo
            </p>
        `;
    });


    // POST FORM SUBMISSION
    document.getElementById('postForm').addEventListener('submit', async e => {
        e.preventDefault();

        const caption = document.getElementById('caption').value.trim();
        const file = input.files[0];

        if (!caption && !file) {
            S.toast('Add a photo or write a caption first.', 'error');
            return;
        }

        const button = document.getElementById('publishButton');

        button.disabled = true;
        button.textContent = 'Publishing…';

        try {
            const body = new FormData();

            body.append('caption', caption);

            if (file) {
                body.append('post_image', file);
            }

            await S.api('/posts', {
                method: 'POST',
                body
            });

            S.toast('Your post is live.');

            location.href = 'home.html';

        } catch (err) {
            S.toast(err.message, 'error');

            button.disabled = false;
            button.textContent = 'Share post';
        }
    });

})();