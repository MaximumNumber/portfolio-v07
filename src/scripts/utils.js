/* ── Carousel scroll ──────────────────────────────────── */

document.querySelectorAll('[data-scroll="left"]').forEach(function (btn) {
    btn.addEventListener('click', function () {
        var el = document.querySelector('.scroll-images');
        if (el) el.scrollBy({ left: -350, behavior: 'smooth' });
    });
});

document.querySelectorAll('[data-scroll="right"]').forEach(function (btn) {
    btn.addEventListener('click', function () {
        var el = document.querySelector('.scroll-images');
        if (el) el.scrollBy({ left: 350, behavior: 'smooth' });
    });
});


/* ── Skeleton helpers ─────────────────────────────────── */

function makeSkeleton(type) {
    const el = document.createElement('div');
    if (type === 'paper') {
        el.className = 'skeleton-paper';
        el.innerHTML =
            '<div class="skeleton-item sk-title"></div>' +
            '<div class="skeleton-item sk-meta"></div>' +
            '<div class="skeleton-item sk-line"></div>' +
            '<div class="skeleton-item sk-line"></div>';
    } else {
        el.className = 'skeleton-recent-card';
        el.innerHTML =
            '<div class="skeleton-item sk-title"></div>' +
            '<div class="skeleton-item sk-meta"></div>' +
            '<div class="skeleton-item sk-desc"></div>';
    }
    return el;
}

function showSkeleton(container, type, count) {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) frag.appendChild(makeSkeleton(type));
    container.appendChild(frag);
}


/* ── Reading time calculator ──────────────────────────── */

function calcReadingTime(md) {
    var words = md
        .replace(/```[\s\S]*?```/g, '')
        .replace(/`[^`]*`/g, '')
        .replace(/!\[.*?\]\(.*?\)/g, '')
        .replace(/\[.*?\]\(.*?\)/g, '')
        .replace(/[#>*_~|]/g, '')
        .trim()
        .split(/\s+/)
        .filter(function (w) { return w.length > 0; });
    return Math.max(1, Math.ceil(words.length / 200));
}


/* ── First image extractor ────────────────────────────── */

function extractFirstMdImage(md) {
    var m = md.match(/!\[.*?\]\(([^\s)]+)/);
    return m ? m[1].trim() : null;
}


/* ── Data fetchers ────────────────────────────────────── */

async function fetchPublications() {
    var PUBS_PER_PAGE = 6;

    const container = document.getElementById('paperList');
    if (!container) return;

    showSkeleton(container, 'paper', 3);

    try {
    const response = await fetch('./data/publications.json', { cache: 'force-cache' });
    const data = await response.json();

    container.innerHTML = '';

    if (data.length === 0) {
        const p = document.createElement('p');
        p.style.cssText = 'text-decoration:none;color:#bdc2d3;font-family:Inconsolata;font-size:20px;display:flex;align-items:center;justify-content:center;';
        p.textContent = 'No Publications Yet';
        const wrap = document.createElement('div');
        wrap.classList.add('paper');
        wrap.appendChild(p);
        container.appendChild(wrap);
        return;
    }

    const fullName = 'Mohammed Khalil';
    const regex = new RegExp('\\b' + fullName + '\\b', 'g');
    const replacement = '<span style="color:#ae6de3;font-weight:bold;">' + fullName + '</span>';

    /* ── Pagination state ── */
    var state = { page: 1 };

    /* ── Pagination element ── */
    var paginationEl = document.createElement('nav');
    paginationEl.className = 'blog-pagination';
    paginationEl.setAttribute('aria-label', 'Publications page navigation');

    /* ── Build publication cards ── */
    const pubCards = [];

    const frag = document.createDocumentFragment();
    data.forEach(paper => {
        const paperUrl = paper.url || '#';
        const div = document.createElement('div');
        div.classList.add('paper');

        const h3 = document.createElement('h3');
        const a = document.createElement('a');
        a.classList.add('paper-name');
        a.href = paperUrl;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = paper.name;
        h3.appendChild(a);
        div.appendChild(h3);

        const metaRow = document.createElement('div');
        metaRow.classList.add('paper-meta-row');

        if (paper.date) {
            const d = new Date(paper.date + 'T00:00:00');
            const dateSpan = document.createElement('span');
            dateSpan.classList.add('blog-date');
            dateSpan.textContent = d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
            metaRow.appendChild(dateSpan);
        }
        if (paper.tag) {
            const tag = document.createElement('span');
            tag.classList.add('blog-tag-pill');
            tag.textContent = paper.tag;
            metaRow.appendChild(tag);
        }
        div.appendChild(metaRow);

        const info = document.createElement('p');
        info.classList.add('paper-info');
        info.innerHTML = (paper['other'] || '').replace(regex, replacement);
        div.appendChild(info);

        frag.appendChild(div);
        pubCards.push({ el: div });
    });
    container.appendChild(frag);
    container.parentNode.insertBefore(paginationEl, container.nextSibling);

    /* ── Pagination renderer ── */
    function renderPagination(totalItems, currentPage) {
        paginationEl.innerHTML = '';
        var totalPages = Math.ceil(totalItems / PUBS_PER_PAGE);
        if (totalPages <= 1) return;

        function goToPage(pg) {
            container.classList.add('paper-div--fading');
            setTimeout(function () {
                state.page = pg;
                applyPage();
                container.scrollIntoView({ behavior: 'smooth', block: 'start' });
                requestAnimationFrame(function () { container.classList.remove('paper-div--fading'); });
            }, 200);
        }

        function makePgNum(pg) {
            var btn = document.createElement('button');
            btn.type = 'button';
            var isActive = pg === currentPage;
            btn.className = 'blog-pg-btn' + (isActive ? ' blog-pg-btn--active' : '');
            btn.textContent = pg;
            btn.setAttribute('aria-label', 'Page ' + pg);
            if (isActive) btn.setAttribute('aria-current', 'page');
            if (!isActive) btn.addEventListener('click', function () { goToPage(pg); });
            return btn;
        }

        function makeEllipsis() {
            var s = document.createElement('span');
            s.className = 'blog-pg-ellipsis';
            s.textContent = '…';
            s.setAttribute('aria-hidden', 'true');
            return s;
        }

        var prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'blog-pg-btn blog-pg-btn--arrow' + (currentPage === 1 ? ' blog-pg-btn--disabled' : '');
        prevBtn.disabled = currentPage === 1;
        prevBtn.setAttribute('aria-label', 'Previous page');
        prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i><span>Prev</span>';
        if (currentPage > 1) prevBtn.addEventListener('click', function () { goToPage(currentPage - 1); });
        paginationEl.appendChild(prevBtn);

        if (totalPages <= 5) {
            for (var i = 1; i <= totalPages; i++) paginationEl.appendChild(makePgNum(i));
        } else {
            var winStart = Math.max(2, currentPage - 1);
            var winEnd   = Math.min(totalPages - 1, currentPage + 1);
            paginationEl.appendChild(makePgNum(1));
            if (winStart > 2) paginationEl.appendChild(makeEllipsis());
            for (var i = winStart; i <= winEnd; i++) paginationEl.appendChild(makePgNum(i));
            if (winEnd < totalPages - 1) paginationEl.appendChild(makeEllipsis());
            paginationEl.appendChild(makePgNum(totalPages));
        }

        var nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'blog-pg-btn blog-pg-btn--arrow' + (currentPage === totalPages ? ' blog-pg-btn--disabled' : '');
        nextBtn.disabled = currentPage === totalPages;
        nextBtn.setAttribute('aria-label', 'Next page');
        nextBtn.innerHTML = '<span>Next</span><i class="fa-solid fa-chevron-right" aria-hidden="true"></i>';
        if (currentPage < totalPages) nextBtn.addEventListener('click', function () { goToPage(currentPage + 1); });
        paginationEl.appendChild(nextBtn);
    }

    /* ── Show only the current page of cards ── */
    function applyPage() {
        var start = (state.page - 1) * PUBS_PER_PAGE;
        var end   = start + PUBS_PER_PAGE;
        pubCards.forEach(function (card, idx) {
            card.el.classList.toggle('blog-post--hidden', idx < start || idx >= end);
        });
        renderPagination(pubCards.length, state.page);
    }

    applyPage();

    } catch (e) {
        container.innerHTML = '<p style="color:#707070;font-family:Noto,sans-serif;font-size:16px;text-align:center;padding:40px 0;">Could not load publications.</p>';
    }
}


async function fetchProjects() {
    const container = document.getElementById('projects-container');
    if (!container) return;

    const response = await fetch('./data/OtherProjects.json', { cache: 'force-cache' });
    const data = await response.json();

    const frag = document.createDocumentFragment();
    data.forEach(project => {
        const projectUrl = project.url;
        const div = document.createElement('div');
        div.classList.add('small');

        const folder = document.createElement('img');
        folder.classList.add('folder');
        folder.src = './src/img/folder.png';
        folder.alt = 'Folder icon';
        folder.loading = 'lazy';

        const titleLink = document.createElement('a');
        titleLink.href = projectUrl;
        titleLink.target = '_blank';
        titleLink.rel = 'noopener noreferrer';
        titleLink.classList.add('proj-name');
        titleLink.textContent = project.title;

        const desc = document.createElement('p');
        desc.classList.add('p-proj');
        desc.textContent = project.container;

        const techWrapper = document.createElement('div');
        techWrapper.classList.add('tech-icons');

        const fwImg = document.createElement('img');
        fwImg.src = project['image src'];
        fwImg.alt = project['image alt'];
        fwImg.loading = 'lazy';
        techWrapper.appendChild(fwImg);

        div.appendChild(folder);
        div.appendChild(titleLink);
        div.appendChild(desc);
        div.appendChild(techWrapper);
        frag.appendChild(div);
    });
    container.appendChild(frag);
}


async function fetchMeanProjects() {
    const container = document.getElementById('meanProjectsList');
    if (!container) return;

    const response = await fetch('./data/MeanProject.json', { cache: 'force-cache' });
    const data = await response.json();

    if (data.length === 0) {
        const p = document.createElement('p');
        p.style.cssText = 'text-align:center;color:#707070;font-family:Raleway,sans-serif;font-size:18px;margin:60px 0;';
        p.textContent = 'No main projects yet.';
        container.appendChild(p);
        return;
    }

    const frag = document.createDocumentFragment();
    data.forEach((project, index) => {
        const isFlip = index % 2 !== 0;

        const card = document.createElement('div');
        card.className = 'mp-card' + (isFlip ? ' mp-card--flip' : '');

        /* ── Decorative watermark number ── */
        const watermark = document.createElement('span');
        watermark.className = 'mp-card__watermark';
        watermark.setAttribute('aria-hidden', 'true');
        watermark.textContent = String(index + 1).padStart(2, '0');
        card.appendChild(watermark);

        /* ── Framed image preview ── */
        const preview = document.createElement('div');
        preview.className = 'mp-card__preview';
        const previewFrame = document.createElement('div');
        previewFrame.className = 'mp-card__preview-frame';
        const img = document.createElement('img');
        img.className = 'mp-card__img';
        img.src = project.image;
        img.alt = project.imageAlt;
        img.loading = 'lazy';
        previewFrame.appendChild(img);
        preview.appendChild(previewFrame);

        /* ── Content body ── */
        const body = document.createElement('div');
        body.className = 'mp-card__body';

        const meta = document.createElement('div');
        meta.className = 'mp-card__meta';

        const chip = document.createElement('span');
        chip.className = 'mp-card__chip';
        chip.textContent = 'Featured';

        const num = document.createElement('span');
        num.className = 'mp-card__num';
        num.textContent = String(index + 1).padStart(2, '0');

        meta.appendChild(chip);
        meta.appendChild(num);

        const title = document.createElement('h2');
        title.className = 'mp-card__title';
        title.textContent = project.title;

        const desc = document.createElement('p');
        desc.className = 'mp-card__desc';
        desc.textContent = project.description;

        const stack = document.createElement('div');
        stack.className = 'mp-card__stack';
        const stackImg = document.createElement('img');
        stackImg.src = project.frameworks;
        stackImg.alt = project.frameworksAlt;
        stackImg.loading = 'lazy';
        stack.appendChild(stackImg);

        const links = document.createElement('div');
        links.className = 'mp-card__links';

        const ghLink = document.createElement('a');
        ghLink.href = project.githubUrl;
        ghLink.target = '_blank';
        ghLink.rel = 'noopener noreferrer';
        ghLink.className = 'mp-card__link';
        ghLink.innerHTML = '<i class="fab fa-github" aria-hidden="true"></i> GitHub';

        const extLink = document.createElement('a');
        extLink.href = project.externalUrl;
        extLink.target = '_blank';
        extLink.rel = 'noopener noreferrer';
        extLink.className = 'mp-card__link mp-card__link--ext';
        extLink.innerHTML = '<i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i> View';

        links.appendChild(ghLink);
        links.appendChild(extLink);

        body.appendChild(meta);
        body.appendChild(title);
        body.appendChild(desc);
        body.appendChild(stack);
        body.appendChild(links);

        /* Alternate: body-left/preview-right vs preview-left/body-right */
        if (isFlip) {
            card.appendChild(preview);
            card.appendChild(body);
        } else {
            card.appendChild(body);
            card.appendChild(preview);
        }

        frag.appendChild(card);
    });
    container.appendChild(frag);
}


async function fetchDatasets() {
    const container = document.getElementById('datasetList');
    if (!container) return;

    try {
    const response = await fetch('./data/datasets.json', { cache: 'force-cache' });
    const data = await response.json();

    if (data.length === 0) {
        container.innerHTML = '<p style="color:#7a7694;font-family:Raleway,sans-serif;font-size:16px;text-align:center;padding:40px 0;">No datasets available.</p>';
        return;
    }

    const frag = document.createDocumentFragment();
    data.forEach(dataset => {
        const card = document.createElement('a');
        card.className = 'ds-card';
        card.href = dataset.url;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';

        const thumb = document.createElement('div');
        thumb.className = 'ds-card__thumb';

        const img = document.createElement('img');
        img.src = dataset.image;
        img.alt = dataset.name;
        img.loading = 'lazy';

        const badge = document.createElement('span');
        badge.className = 'ds-card__badge';
        badge.textContent = dataset.tag || 'Dataset';

        thumb.appendChild(img);
        thumb.appendChild(badge);

        const body = document.createElement('div');
        body.className = 'ds-card__body';

        const title = document.createElement('h3');
        title.className = 'ds-card__title';
        title.textContent = dataset.name;

        const desc = document.createElement('p');
        desc.className = 'ds-card__desc';
        desc.textContent = dataset.container;

        const hf = document.createElement('span');
        hf.className = 'ds-card__hf';
        hf.innerHTML = '<i class="fas fa-database" aria-hidden="true"></i> HuggingFace';

        body.appendChild(title);
        body.appendChild(desc);
        body.appendChild(hf);

        card.appendChild(thumb);
        card.appendChild(body);
        frag.appendChild(card);
    });
    container.appendChild(frag);
    } catch (e) {
        container.innerHTML = '<p style="color:#707070;font-family:Raleway,sans-serif;font-size:16px;text-align:center;padding:40px 0;">Could not load datasets.</p>';
    }
}


async function fetchSocial() {
    const container = document.getElementById('socialLinks');
    if (!container) return;

    const response = await fetch('./data/social.json', { cache: 'force-cache' });
    const data = await response.json();

    const frag = document.createDocumentFragment();
    data.forEach(item => {
        const link = document.createElement('a');
        link.href = item.url;
        if (item.target) { link.target = item.target; link.rel = 'noopener noreferrer'; }
        link.classList.add('img-bac');
        if (item.alt) { link.title = item.alt; link.setAttribute('aria-label', item.alt); }

        const img = document.createElement('img');
        img.classList.add('icon');
        img.src = item.icon;
        img.alt = item.alt;
        img.loading = 'lazy';

        link.appendChild(img);
        frag.appendChild(link);
    });
    container.appendChild(frag);
}


async function fetchBlogs() {
    var POSTS_PER_PAGE = 6;

    const container = document.getElementById('blogList');
    if (!container) return;

    showSkeleton(container, 'paper', 3);

    try {
    const response = await fetch('./data/blogs.json', { cache: 'default' });
    const data = await response.json();

    container.innerHTML = '';

    if (data.length === 0) {
        const p = document.createElement('p');
        p.style.cssText = 'text-decoration:none;color:#bdc2d3;font-family:Inconsolata;font-size:20px;display:flex;align-items:center;justify-content:center;';
        p.textContent = 'No posts yet.';
        const wrap = document.createElement('div');
        wrap.classList.add('paper');
        wrap.appendChild(p);
        container.appendChild(wrap);
        return;
    }

    /* ── Shared filter + page state ──────────────────────── */
    var state = { tag: null, query: '', page: 1 };
    var applyFilter = null;

    /* ── "No results" empty-state element ────────────────── */
    var noResults = document.createElement('p');
    noResults.className = 'blog-no-results';
    noResults.setAttribute('aria-live', 'polite');

    /* ── Count label ──────────────────────────────────────── */
    var countEl = document.createElement('p');
    countEl.className = 'blog-filter-count';
    countEl.style.display = 'none';

    /* ── Pagination element ───────────────────────────────── */
    var paginationEl = document.createElement('nav');
    paginationEl.className = 'blog-pagination';
    paginationEl.setAttribute('aria-label', 'Blog page navigation');

    /* ── Build post cards ─────────────────────────────────── */
    const postCards = [];

    const frag = document.createDocumentFragment();
    data.forEach(post => {
        const postUrl = 'blog-post.html?post=' + post.file;
        const div = document.createElement('div');
        div.classList.add('paper');

        const blogInner = document.createElement('div');
        blogInner.classList.add('blog-list-inner');

        const thumbPlaceholder = document.createElement('div');
        thumbPlaceholder.classList.add('blog-list-thumb-placeholder');
        thumbPlaceholder.innerHTML = '<i class="fa-regular fa-newspaper" aria-hidden="true"></i>';

        const blogBody = document.createElement('div');
        blogBody.classList.add('blog-list-body');

        const h3 = document.createElement('h3');
        const titleLink = document.createElement('a');
        titleLink.classList.add('paper-name');
        titleLink.href = postUrl;
        titleLink.textContent = post.title;
        h3.appendChild(titleLink);

        const metaRow = document.createElement('div');
        metaRow.classList.add('paper-meta-row');

        if (post.date) {
            const d = new Date(post.date + 'T00:00:00');
            const dateSpan = document.createElement('span');
            dateSpan.classList.add('blog-date');
            dateSpan.textContent = d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
            metaRow.appendChild(dateSpan);
        }

        if (post.series) {
            var seriesPill = document.createElement('span');
            seriesPill.classList.add('blog-series-pill');
            seriesPill.title = post.series.name;
            seriesPill.innerHTML = '<i class="fa-solid fa-layer-group" aria-hidden="true"></i> Part ' + post.series.part + ' of ' + post.series.total;
            metaRow.appendChild(seriesPill);
        }

        (post.tags || []).forEach(tag => {
            const pill = document.createElement('span');
            pill.classList.add('blog-tag-pill', 'blog-tag-pill--clickable');
            pill.textContent = tag;
            pill.setAttribute('role', 'button');
            pill.setAttribute('tabindex', '0');
            pill.setAttribute('aria-label', 'Filter by ' + tag);
            pill.addEventListener('click', function (e) {
                e.preventDefault();
                e.stopPropagation();
                state.tag = state.tag === tag ? null : tag;
                state.page = 1;
                if (applyFilter) applyFilter();
            });
            pill.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    state.tag = state.tag === tag ? null : tag;
                    state.page = 1;
                    if (applyFilter) applyFilter();
                }
            });
            metaRow.appendChild(pill);
        });

        const rt = document.createElement('span');
        rt.classList.add('blog-reading-time');
        rt.textContent = '';
        metaRow.appendChild(rt);

        fetch('./data/blogs/' + post.file, { cache: 'default' })
            .then(function (r) { return r.text(); })
            .then(function (md) {
                rt.textContent = calcReadingTime(md) + ' min read';
                var imgSrc = extractFirstMdImage(md);
                if (imgSrc) {
                    var thumb = document.createElement('img');
                    thumb.classList.add('blog-list-thumb');
                    thumb.src = imgSrc;
                    thumb.alt = post.title;
                    thumb.loading = 'lazy';
                    thumb.onerror = function () {
                        if (thumb.parentNode) thumb.parentNode.replaceChild(thumbPlaceholder, thumb);
                    };
                    if (thumbPlaceholder.parentNode) thumbPlaceholder.parentNode.replaceChild(thumb, thumbPlaceholder);
                }
            })
            .catch(function () {});

        const desc = document.createElement('p');
        desc.classList.add('paper-info');
        desc.textContent = post.description;

        blogBody.appendChild(h3);
        blogBody.appendChild(metaRow);
        blogBody.appendChild(desc);
        blogInner.appendChild(thumbPlaceholder);
        blogInner.appendChild(blogBody);
        div.appendChild(blogInner);
        frag.appendChild(div);

        postCards.push({ el: div, tags: post.tags || [], title: post.title, description: post.description || '' });
    });
    container.appendChild(frag);
    container.appendChild(noResults);
    container.parentNode.insertBefore(paginationEl, container.nextSibling);

    /* ── Tag filter bar ───────────────────────────────────── */
    const filterBar = document.getElementById('tagFilters');
    if (!filterBar) return;

    const allTags = [];
    data.forEach(function (post) {
        (post.tags || []).forEach(function (tag) {
            if (!allTags.includes(tag)) allTags.push(tag);
        });
    });

    if (allTags.length > 0) {
        const barFrag = document.createDocumentFragment();

        const allBtn = document.createElement('button');
        allBtn.classList.add('tag-filter-btn', 'tag-filter-btn--active');
        allBtn.textContent = 'All';
        allBtn.dataset.tag = '';
        allBtn.setAttribute('aria-pressed', 'true');
        allBtn.addEventListener('click', function () {
            state.tag = null;
            state.page = 1;
            if (applyFilter) applyFilter();
        });
        barFrag.appendChild(allBtn);

        allTags.forEach(function (tag) {
            const btn = document.createElement('button');
            btn.classList.add('tag-filter-btn');
            btn.textContent = tag;
            btn.dataset.tag = tag;
            btn.setAttribute('aria-pressed', 'false');
            btn.addEventListener('click', function () {
                state.tag = state.tag === tag ? null : tag;
                state.page = 1;
                if (applyFilter) applyFilter();
            });
            barFrag.appendChild(btn);
        });

        filterBar.appendChild(barFrag);
        filterBar.insertAdjacentElement('afterend', countEl);
    }

    /* ── Search input ─────────────────────────────────────── */
    var searchInput = document.getElementById('blogSearchInput');
    if (searchInput) {
        searchInput.addEventListener('input', function () {
            state.query = this.value.trim().toLowerCase();
            state.page = 1;
            if (applyFilter) applyFilter();
        });
    }

    /* ── Pagination renderer ──────────────────────────────── */
    function renderPagination(totalItems, currentPage) {
        paginationEl.innerHTML = '';
        var totalPages = Math.ceil(totalItems / POSTS_PER_PAGE);
        if (totalPages <= 1) return;

        function goToPage(pg) {
            container.classList.add('paper-div--fading');
            setTimeout(function () {
                state.page = pg;
                applyFilter();
                container.scrollIntoView({ behavior: 'smooth', block: 'start' });
                requestAnimationFrame(function () { container.classList.remove('paper-div--fading'); });
            }, 200);
        }

        function makePgNum(pg) {
            var btn = document.createElement('button');
            btn.type = 'button';
            var isActive = pg === currentPage;
            btn.className = 'blog-pg-btn' + (isActive ? ' blog-pg-btn--active' : '');
            btn.textContent = pg;
            btn.setAttribute('aria-label', 'Page ' + pg);
            if (isActive) btn.setAttribute('aria-current', 'page');
            if (!isActive) btn.addEventListener('click', function () { goToPage(pg); });
            return btn;
        }

        function makeEllipsis() {
            var s = document.createElement('span');
            s.className = 'blog-pg-ellipsis';
            s.textContent = '…';
            s.setAttribute('aria-hidden', 'true');
            return s;
        }

        /* ── Prev ── */
        var prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'blog-pg-btn blog-pg-btn--arrow' + (currentPage === 1 ? ' blog-pg-btn--disabled' : '');
        prevBtn.disabled = currentPage === 1;
        prevBtn.setAttribute('aria-label', 'Previous page');
        prevBtn.innerHTML = '<i class="fa-solid fa-chevron-left" aria-hidden="true"></i><span>Prev</span>';
        if (currentPage > 1) prevBtn.addEventListener('click', function () { goToPage(currentPage - 1); });
        paginationEl.appendChild(prevBtn);

        /* ── Page numbers: always show 5 numbered buttons + ellipsis ── *
         *  Pattern:  1  …  cur-1  cur  cur+1  …  N
         *  Short (≤5 pages): show all numbers, no ellipsis              */
        if (totalPages <= 5) {
            for (var i = 1; i <= totalPages; i++) paginationEl.appendChild(makePgNum(i));
        } else {
            /* Window of 3 around current, plus always-visible first/last */
            var winStart = Math.max(2, currentPage - 1);
            var winEnd   = Math.min(totalPages - 1, currentPage + 1);

            paginationEl.appendChild(makePgNum(1));

            if (winStart > 2) paginationEl.appendChild(makeEllipsis());

            for (var i = winStart; i <= winEnd; i++) paginationEl.appendChild(makePgNum(i));

            if (winEnd < totalPages - 1) paginationEl.appendChild(makeEllipsis());

            paginationEl.appendChild(makePgNum(totalPages));
        }

        /* ── Next ── */
        var nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'blog-pg-btn blog-pg-btn--arrow' + (currentPage === totalPages ? ' blog-pg-btn--disabled' : '');
        nextBtn.disabled = currentPage === totalPages;
        nextBtn.setAttribute('aria-label', 'Next page');
        nextBtn.innerHTML = '<span>Next</span><i class="fa-solid fa-chevron-right" aria-hidden="true"></i>';
        if (currentPage < totalPages) nextBtn.addEventListener('click', function () { goToPage(currentPage + 1); });
        paginationEl.appendChild(nextBtn);
    }

    /* ── Filter + paginate function ───────────────────────── */
    applyFilter = function () {
        var t = state.tag;
        var q = state.query;
        var isFiltered = t !== null || q !== '';

        /* Cards that match the current filter */
        var matched = postCards.filter(function (card) {
            var matchTag    = t === null || card.tags.includes(t);
            var matchSearch = q === '' ||
                card.title.toLowerCase().includes(q) ||
                card.description.toLowerCase().includes(q);
            return matchTag && matchSearch;
        });

        /* Clamp page so it never exceeds available pages */
        var totalPages = Math.max(1, Math.ceil(matched.length / POSTS_PER_PAGE));
        if (state.page > totalPages) state.page = totalPages;

        /* Show only the current page of matched cards; hide everything else */
        var start = (state.page - 1) * POSTS_PER_PAGE;
        var end   = start + POSTS_PER_PAGE;
        postCards.forEach(function (card) {
            var matchIdx  = matched.indexOf(card);
            var inPage    = matchIdx >= start && matchIdx < end;
            card.el.classList.toggle('blog-post--hidden', !inPage);
        });

        /* Pagination — always render (applies to both filtered and unfiltered sets) */
        renderPagination(matched.length, state.page);

        /* Count label (only when a filter is active) */
        if (isFiltered) {
            var visible = matched.length;
            var total   = postCards.length;
            countEl.textContent = visible === total
                ? total + (total === 1 ? ' post' : ' posts')
                : visible + ' of ' + total + (total === 1 ? ' post' : ' posts');
            countEl.style.display = 'block';
        } else {
            countEl.style.display = 'none';
        }

        /* Empty state */
        if (matched.length === 0) {
            var hint = [];
            if (q) hint.push('\u201c' + q + '\u201d');
            if (t) hint.push('tag \u201c' + t + '\u201d');
            noResults.textContent = 'No posts found' + (hint.length ? ' for ' + hint.join(' with ') : '') + '.';
            noResults.classList.add('visible');
        } else {
            noResults.classList.remove('visible');
        }

        /* Tag filter buttons */
        filterBar.querySelectorAll('.tag-filter-btn').forEach(function (btn) {
            var isAll    = btn.dataset.tag === '';
            var isActive = t === null ? isAll : btn.dataset.tag === t;
            btn.classList.toggle('tag-filter-btn--active', isActive);
            btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });

        /* Clickable pills inside post cards */
        container.querySelectorAll('.blog-tag-pill--clickable').forEach(function (pill) {
            pill.classList.toggle('blog-tag-pill--active', pill.textContent === t);
        });
    };

    /* ── Initial render ───────────────────────────────────── */
    applyFilter();

    /* ── Save filter state when clicking a post link ─────── */
    container.addEventListener('click', function (e) {
        var a = e.target.closest('a.paper-name');
        if (a) {
            try {
                sessionStorage.setItem('blogFilterState', JSON.stringify({ tag: state.tag, query: state.query, page: state.page }));
            } catch (err) {}
        }
    });

    /* ── Restore filter state when returning from a post ─── */
    try {
        var saved = sessionStorage.getItem('blogFilterState');
        if (saved) {
            sessionStorage.removeItem('blogFilterState');
            var savedState = JSON.parse(saved);
            if (savedState.query) {
                state.query = savedState.query;
                if (searchInput) searchInput.value = savedState.query;
            }
            if (savedState.tag)  state.tag  = savedState.tag;
            if (savedState.page) state.page = savedState.page;
            applyFilter();
        }
    } catch (err) {}

    } catch (e) {
        container.innerHTML = '<p style="color:#707070;font-family:Noto,sans-serif;font-size:16px;text-align:center;padding:40px 0;">Could not load posts.</p>';
    }
}


async function fetchCertificates() {
    const container = document.getElementById('certificates-container');
    if (!container) return;

    try {
        const response = await fetch('./data/certificates.json', { cache: 'force-cache' });
        const data = await response.json();

        const frag = document.createDocumentFragment();
        data.forEach(function (item) {
            const div = document.createElement('div');
            div.classList.add('child');

            const img = document.createElement('img');
            img.classList.add('child-img');
            img.src = item['image path'];
            img.alt = item['image alt'];
            img.loading = 'lazy';

            const link = document.createElement('a');
            link.href = item['certificate url'];
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.classList.add('cert-link');
            link.textContent = item.title;

            div.appendChild(img);
            div.appendChild(link);
            frag.appendChild(div);
        });
        container.appendChild(frag);
    } catch (e) {
        container.innerHTML = '';
    }
}


async function fetchHomepageProjects() {
    const container = document.getElementById('hp-projects');
    if (!container) return;

    showSkeleton(container, 'card', 2);

    try {
    const response = await fetch('./data/MeanProject.json', { cache: 'force-cache' });
    const data = await response.json();

    container.innerHTML = '';

    const frag = document.createDocumentFragment();
    data.slice(0, 2).forEach(project => {
        const card = document.createElement('div');
        card.classList.add('recent-card');

        const inner = document.createElement('div');
        inner.classList.add('recent-card-inner');

        const thumb = document.createElement('img');
        thumb.src = project.image;
        thumb.alt = project.imageAlt;
        thumb.classList.add('recent-card-thumb');
        thumb.loading = 'lazy';
        thumb.onerror = function () { thumb.style.display = 'none'; };

        const body = document.createElement('div');
        body.classList.add('recent-card-body');

        const titleLink = document.createElement('a');
        titleLink.classList.add('recent-card-title');
        titleLink.href = project.githubUrl;
        titleLink.target = '_blank';
        titleLink.rel = 'noopener noreferrer';
        titleLink.textContent = project.title;

        const meta = document.createElement('div');
        meta.classList.add('recent-card-meta');

        (project.frameworksAlt || '').split(',').map(function (l) { return l.trim(); }).filter(Boolean).forEach(function (lang) {
            const pill = document.createElement('span');
            pill.classList.add('blog-tag-pill');
            pill.textContent = lang;
            meta.appendChild(pill);
        });

        const desc = document.createElement('p');
        desc.classList.add('recent-card-desc');
        desc.textContent = project.description;

        body.appendChild(titleLink);
        body.appendChild(meta);
        body.appendChild(desc);
        inner.appendChild(thumb);
        inner.appendChild(body);
        card.appendChild(inner);
        frag.appendChild(card);
    });
    container.appendChild(frag);
    } catch (e) {
        container.innerHTML = '';
    }
}


async function fetchHomepagePublications() {
    const container = document.getElementById('hp-publications');
    if (!container) return;

    showSkeleton(container, 'card', 2);

    try {
    const response = await fetch('./data/publications.json', { cache: 'force-cache' });
    const data = await response.json();

    container.innerHTML = '';

    if (data.length === 0) {
        const p = document.createElement('p');
        p.style.cssText = 'color:#707070;font-family:Noto,sans-serif;font-size:16px;';
        p.textContent = 'No publications yet.';
        container.appendChild(p);
        return;
    }

    const fullName = 'Mohammed Khalil';
    const regex = new RegExp('\\b' + fullName + '\\b', 'g');
    const replacement = '<span style="color:#ae6de3;font-weight:bold;">' + fullName + '</span>';

    const frag = document.createDocumentFragment();
    data.slice(0, 2).forEach(paper => {
        const paperUrl = paper.url || '#';
        const card = document.createElement('div');
        card.classList.add('recent-card');

        const titleLink = document.createElement('a');
        titleLink.classList.add('recent-card-title');
        titleLink.href = paperUrl;
        titleLink.target = '_blank';
        titleLink.rel = 'noopener noreferrer';
        titleLink.textContent = paper.name;

        const meta = document.createElement('div');
        meta.classList.add('recent-card-meta');

        if (paper.date) {
            const d = new Date(paper.date + 'T00:00:00');
            const dateSpan = document.createElement('span');
            dateSpan.classList.add('blog-date');
            dateSpan.textContent = d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
            meta.appendChild(dateSpan);
        }
        if (paper.tag) {
            const tagSpan = document.createElement('span');
            tagSpan.classList.add('blog-tag-pill');
            tagSpan.textContent = paper.tag;
            meta.appendChild(tagSpan);
        }

        const desc = document.createElement('p');
        desc.classList.add('recent-card-desc');
        desc.innerHTML = (paper['other'] || '').replace(regex, replacement);

        card.appendChild(titleLink);
        card.appendChild(meta);
        card.appendChild(desc);
        frag.appendChild(card);
    });
    container.appendChild(frag);
    } catch (e) {
        container.innerHTML = '';
    }
}


async function fetchHomepageBlogs() {
    const container = document.getElementById('hp-blogs');
    if (!container) return;

    showSkeleton(container, 'card', 2);

    try {
    const response = await fetch('./data/blogs.json', { cache: 'default' });
    const data = await response.json();

    container.innerHTML = '';

    if (data.length === 0) {
        const p = document.createElement('p');
        p.style.cssText = 'color:#707070;font-family:Noto,sans-serif;font-size:16px;';
        p.textContent = 'No articles yet.';
        container.appendChild(p);
        return;
    }

    const frag = document.createDocumentFragment();
    data.slice(0, 2).forEach(post => {
        const postUrl = 'blog-post.html?post=' + post.file;
        const card = document.createElement('div');
        card.classList.add('recent-card');

        const inner = document.createElement('div');
        inner.classList.add('recent-card-inner');

        const thumbPlaceholder = document.createElement('div');
        thumbPlaceholder.classList.add('recent-card-thumb', 'blog-thumb-placeholder');
        thumbPlaceholder.innerHTML = '<i class="fa-regular fa-newspaper" aria-hidden="true"></i>';

        const body = document.createElement('div');
        body.classList.add('recent-card-body');

        const titleLink = document.createElement('a');
        titleLink.classList.add('recent-card-title');
        titleLink.href = postUrl;
        titleLink.textContent = post.title;

        const meta = document.createElement('div');
        meta.classList.add('recent-card-meta');

        if (post.date) {
            const d = new Date(post.date + 'T00:00:00');
            const dateSpan = document.createElement('span');
            dateSpan.classList.add('blog-date');
            dateSpan.textContent = d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
            meta.appendChild(dateSpan);
        }

        if (post.series) {
            const seriesPill = document.createElement('span');
            seriesPill.classList.add('blog-series-pill');
            seriesPill.title = post.series.name;
            seriesPill.innerHTML = '<i class="fa-solid fa-layer-group" aria-hidden="true"></i> Part ' + post.series.part + ' of ' + post.series.total;
            meta.appendChild(seriesPill);
        }

        (post.tags || []).forEach(function (tag) {
            const pill = document.createElement('span');
            pill.classList.add('blog-tag-pill');
            pill.textContent = tag;
            meta.appendChild(pill);
        });

        const rt = document.createElement('span');
        rt.classList.add('blog-reading-time');
        rt.textContent = post.readingTime ? (post.readingTime + ' read') : '';
        meta.appendChild(rt);

        fetch('./data/blogs/' + post.file, { cache: 'default' })
            .then(function (r) { return r.text(); })
            .then(function (md) {
                rt.textContent = calcReadingTime(md) + ' min read';
                var imgSrc = extractFirstMdImage(md);
                if (imgSrc) {
                    var thumb = document.createElement('img');
                    thumb.classList.add('recent-card-thumb');
                    thumb.src = imgSrc;
                    thumb.alt = post.title;
                    thumb.loading = 'lazy';
                    thumb.onerror = function () {
                        if (thumb.parentNode) thumb.parentNode.replaceChild(thumbPlaceholder, thumb);
                    };
                    if (thumbPlaceholder.parentNode) thumbPlaceholder.parentNode.replaceChild(thumb, thumbPlaceholder);
                }
            })
            .catch(function () {});

        const desc = document.createElement('p');
        desc.classList.add('recent-card-desc');
        desc.textContent = post.description;

        body.appendChild(titleLink);
        body.appendChild(meta);
        body.appendChild(desc);
        inner.appendChild(thumbPlaceholder);
        inner.appendChild(body);
        card.appendChild(inner);
        frag.appendChild(card);
    });
    container.appendChild(frag);
    } catch (e) {
        container.innerHTML = '';
    }
}


async function fetchBlogPost() {
    var container = document.getElementById('blog-post-container');
    if (!container) return;

    container.innerHTML =
        '<div class="blog-post-wrapper" style="padding-top:120px;">' +
        '<div class="skeleton-paper" style="margin-bottom:20px;"><div class="skeleton-item sk-title" style="width:80%;height:32px;"></div></div>' +
        '<div class="skeleton-paper"><div class="skeleton-item sk-meta" style="width:40%;"></div>' +
        '<div class="skeleton-item sk-line"></div><div class="skeleton-item sk-line"></div>' +
        '<div class="skeleton-item sk-line"></div><div class="skeleton-item sk-line" style="width:60%;"></div></div>' +
        '</div>';

    function showError(msg) {
        container.innerHTML =
            '<div class="blog-post-wrapper">' +
            '<a class="blog-back-link" href="blogs.html">⟵ Back to Blog</a>' +
            '<p style="color:#707070;font-family:Noto,sans-serif;font-size:18px;margin-top:40px;">' + msg + '</p>' +
            '</div>';
    }

    var params = new URLSearchParams(window.location.search);
    var postFile = params.get('post');

    if (!postFile) {
        showError('No post specified.');
        return;
    }

    if (!postFile.endsWith('.md')) {
        postFile = postFile + '.md';
    }

    try {
        var markedRenderer = new marked.Renderer();

        markedRenderer.link = function (href, title, text) {
            var isExternal = /^https?:\/\//.test(href);
            var attrs = 'href="' + (href || '#') + '"';
            if (title) attrs += ' title="' + title + '"';
            if (isExternal) attrs += ' target="_blank" rel="noopener noreferrer"';
            return '<a ' + attrs + '>' + text + '</a>';
        };

        markedRenderer.image = function (href, title, alt) {
            var customWidth = null;
            var customHeight = null;
            var caption = alt || '';

            if (title) {
                var sizeMatch = title.match(/^(\d+)(?:x(\d+))?(?:\s+([\s\S]*))?$/);
                if (sizeMatch) {
                    customWidth = parseInt(sizeMatch[1], 10);
                    if (sizeMatch[2]) customHeight = parseInt(sizeMatch[2], 10);
                    caption = sizeMatch[3] ? sizeMatch[3].trim() : (alt || '');
                } else {
                    caption = title;
                }
            }

            var sizeStyle = '';
            if (customWidth) {
                sizeStyle = 'width:' + customWidth + 'px !important;min-width:0 !important;';
                if (customHeight) sizeStyle += 'height:' + customHeight + 'px !important;';
                else sizeStyle += 'height:auto !important;';
            }

            var imgAttrs = 'src="' + (href || '') + '" alt="' + (alt || '') + '" loading="lazy"';
            if (sizeStyle) imgAttrs += ' style="' + sizeStyle + '"';

            var figureStyle = customWidth ? ' style="width:' + customWidth + 'px"' : '';

            if (caption) {
                return '<figure class="blog-figure"' + figureStyle + '>' +
                    '<img ' + imgAttrs + ' class="blog-figure-img' + (customWidth ? ' blog-figure-img--custom' : '') + '"' +
                    ' onerror="this.parentElement.classList.add(\'blog-img-error\')">' +
                    '<figcaption class="blog-figcaption">' + caption + '</figcaption>' +
                    '</figure>';
            }
            return '<figure class="blog-figure"' + figureStyle + '>' +
                '<img ' + imgAttrs + ' class="blog-figure-img' + (customWidth ? ' blog-figure-img--custom' : '') + '"' +
                ' onerror="this.parentElement.classList.add(\'blog-img-error\')">' +
                '</figure>';
        };

        var metaRes = fetch('./data/blogs.json', { cache: 'default' });
        var contentRes = fetch('./data/blogs/' + postFile, { cache: 'default' });
        var resolved = await Promise.all([metaRes, contentRes]);

        if (!resolved[1].ok) {
            showError('Post not found.');
            return;
        }

        var parsed = await Promise.all([resolved[0].json(), resolved[1].text()]);
        var posts = parsed[0];
        var markdown = parsed[1];

        var meta = null;
        for (var i = 0; i < posts.length; i++) {
            if (posts[i].file === postFile) { meta = posts[i]; break; }
        }
        if (!meta) meta = {};

        if (meta.title) document.title = meta.title + ' — Blog';

        var tagsHTML = '';
        if (meta.tags) {
            for (var j = 0; j < meta.tags.length; j++) {
                tagsHTML += '<span class="blog-tag-pill">' + meta.tags[j] + '</span>';
            }
        }

        var dateHTML = '';
        if (meta.date) {
            var d = new Date(meta.date + 'T00:00:00');
            dateHTML = '<span class="blog-post-date">' +
                d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) +
                '</span>';
        }

        /* ── Series banner + prev/next navigation ──────────── */
        var seriesBannerHTML = '';
        var seriesFooterHTML = '';
        if (meta.series && meta.series.name) {
            var seriesPosts = posts
                .filter(function (p) { return p.series && p.series.name === meta.series.name; })
                .sort(function (a, b) { return a.series.part - b.series.part; });

            var currentIdx = seriesPosts.findIndex(function (p) { return p.file === postFile; });
            var prevPost   = currentIdx > 0 ? seriesPosts[currentIdx - 1] : null;
            var nextPost   = currentIdx < seriesPosts.length - 1 ? seriesPosts[currentIdx + 1] : null;

            var badgeLabel = 'Part ' + meta.series.part + ' of ' + meta.series.total + ' \u00b7 ' + meta.series.name;

            var prevLink = prevPost
                ? '<a class="series-nav-link series-nav-prev" href="blog-post.html?post=' + prevPost.file + '">' +
                  '<i class="fa-solid fa-arrow-left" aria-hidden="true"></i>' +
                  '<span class="series-nav-label"><span class="series-nav-hint">Previous</span>' +
                  '<span class="series-nav-title">' + prevPost.title + '</span></span>' +
                  '</a>'
                : '<span class="series-nav-link series-nav-prev series-nav-link--empty"></span>';

            var nextLink = nextPost
                ? '<a class="series-nav-link series-nav-next" href="blog-post.html?post=' + nextPost.file + '">' +
                  '<span class="series-nav-label"><span class="series-nav-hint">Next</span>' +
                  '<span class="series-nav-title">' + nextPost.title + '</span></span>' +
                  '<i class="fa-solid fa-arrow-right" aria-hidden="true"></i>' +
                  '</a>'
                : '<span class="series-nav-link series-nav-next series-nav-link--empty"></span>';

            var tocLabel  = 'All ' + seriesPosts.length + ' parts in this series';

            var tocItemsHTML = seriesPosts.map(function (p) {
                var isCurrent = p.file === postFile;
                return '<a href="blog-post.html?post=' + p.file + '" class="series-toc-item' + (isCurrent ? ' series-toc-item--active' : '') + '">' +
                    '<span class="series-toc-num">' + p.series.part + '</span>' +
                    '<span class="series-toc-title">' + p.title + '</span>' +
                    '</a>';
            }).join('');

            seriesBannerHTML =
                '<div class="series-banner">' +
                '<div class="series-banner-badge">' +
                '<i class="fa-solid fa-layer-group" aria-hidden="true"></i>' +
                '<span>' + badgeLabel + '</span>' +
                '</div>' +
                '<details class="series-toc-details">' +
                '<summary class="series-toc-summary">' +
                '<i class="fa-solid fa-list-ul" aria-hidden="true"></i>' +
                tocLabel +
                '<i class="fa-solid fa-chevron-down series-toc-chevron" aria-hidden="true"></i>' +
                '</summary>' +
                '<div class="series-toc">' + tocItemsHTML + '</div>' +
                '</details>' +
                '</div>';

            seriesFooterHTML =
                '<div class="series-nav-footer">' +
                prevLink +
                nextLink +
                '</div>';
        }

        var bodyHTML = marked.parse(markdown, { renderer: markedRenderer });

        var readingMins = calcReadingTime(markdown);
        var readingTimeHTML = '<span class="blog-reading-time">' + readingMins + ' min read</span>';

        var bmcHTML =
            '<div class="bmc-post-section">' +
            '<p>If you found this article helpful or enjoyable, consider supporting my work — it means a lot and helps me keep writing!</p>' +
            '<a class="bmc-post-btn" href="https://buymeacoffee.com/v3xlrm1nowo1" target="_blank" rel="noopener noreferrer">' +
            '<i class="fa-solid fa-mug-hot"></i> Buy me a coffee' +
            '</a>' +
            '</div>';

        var shareURL = window.location.href;
        var twitterText = encodeURIComponent((meta.title || 'Blog post') + ' \u2014 by @v3xlrm1nOwo1\n');
        var twitterHref = 'https://twitter.com/intent/tweet?text=' + twitterText + '&url=' + encodeURIComponent(shareURL);
        var linkedInHref = 'https://www.linkedin.com/sharing/share-offsite/?url=' + encodeURIComponent(shareURL);
        var shareHTML =
            '<div class="post-share">' +
            '<span class="post-share-label">Share:</span>' +
            '<button class="post-share-btn" id="share-copy-link" type="button" aria-label="Copy link to clipboard">' +
            '<i class="fa-regular fa-copy"></i> Copy Link' +
            '</button>' +
            '<a class="post-share-btn" href="' + twitterHref + '" target="_blank" rel="noopener noreferrer" aria-label="Share on X">' +
            '<i class="fa-brands fa-x-twitter"></i> Share on X' +
            '</a>' +
            '<a class="post-share-btn post-share-btn--linkedin" href="' + linkedInHref + '" target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn">' +
            '<i class="fa-brands fa-linkedin-in"></i> Share on LinkedIn' +
            '</a>' +
            '</div>';

        container.innerHTML =
            '<div class="blog-post-wrapper">' +
            '<a class="blog-back-link" href="blogs.html">⟵ Back to Blog</a>' +
            seriesBannerHTML +
            (meta.title ? '<h1 class="blog-post-title">' + meta.title + '</h1>' : '') +
            '<div class="blog-post-meta">' +
            dateHTML +
            (tagsHTML || readingTimeHTML ? '<div class="blog-post-tags">' + tagsHTML + readingTimeHTML + '</div>' : '') +
            '</div>' +
            shareHTML +
            '<hr class="blog-divider">' +
            '<div class="blog-content">' + bodyHTML + '</div>' +
            seriesFooterHTML +
            bmcHTML +
            '</div>';

        var copyLinkBtn = document.getElementById('share-copy-link');
        if (copyLinkBtn) {
            copyLinkBtn.addEventListener('click', function () {
                var doSuccess = function () {
                    copyLinkBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
                    copyLinkBtn.classList.add('copied');
                    setTimeout(function () {
                        copyLinkBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copy Link';
                        copyLinkBtn.classList.remove('copied');
                    }, 2200);
                };
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(shareURL).then(doSuccess).catch(function () {});
                }
            });
        }

        var firstH1 = container.querySelector('.blog-content h1:first-child');
        if (firstH1) firstH1.remove();

        document.querySelectorAll('.blog-content pre code').forEach(function (block) {
            hljs.highlightElement(block);
        });

        /* ── Language badge ──────────────────────────────────────────── */
        var langDisplayNames = {
            python: 'Python', javascript: 'JavaScript', js: 'JavaScript',
            typescript: 'TypeScript', ts: 'TypeScript', bash: 'Bash',
            shell: 'Shell', sh: 'Shell', zsh: 'Zsh', json: 'JSON',
            html: 'HTML', css: 'CSS', scss: 'SCSS', sql: 'SQL',
            java: 'Java', cpp: 'C++', 'c++': 'C++', c: 'C', rust: 'Rust',
            go: 'Go', ruby: 'Ruby', php: 'PHP', swift: 'Swift',
            kotlin: 'Kotlin', r: 'R', yaml: 'YAML', toml: 'TOML',
            xml: 'XML', markdown: 'Markdown', dockerfile: 'Dockerfile',
            makefile: 'Makefile', lua: 'Lua', perl: 'Perl', scala: 'Scala',
            haskell: 'Haskell', julia: 'Julia', matlab: 'MATLAB',
            powershell: 'PowerShell', plaintext: 'Text', text: 'Text'
        };

        document.querySelectorAll('.blog-content pre code').forEach(function (block) {
            var lang = null;
            if (block.result && block.result.language) {
                lang = block.result.language;
            } else {
                block.classList.forEach(function (cls) {
                    if (cls.startsWith('language-')) lang = cls.slice(9);
                });
            }
            if (!lang) return;
            var lower = lang.toLowerCase();
            if (lower === 'plaintext' || lower === 'text') return;
            var display = langDisplayNames[lower] || (lang.charAt(0).toUpperCase() + lang.slice(1));
            var badge = document.createElement('span');
            badge.className = 'code-lang-badge';
            badge.textContent = display;
            var pre = block.parentElement;
            pre.classList.add('has-lang-badge');
            pre.insertBefore(badge, pre.firstChild);
        });

        document.querySelectorAll('.blog-content pre').forEach(function (pre) {
            var btn = document.createElement('button');
            btn.className = 'copy-code-btn';
            btn.setAttribute('aria-label', 'Copy code');
            btn.innerHTML = '<i class="fa-regular fa-copy"></i>';
            btn.addEventListener('click', function () {
                var code = pre.querySelector('code');
                var text = code ? code.innerText : pre.innerText;
                var doSuccess = function () {
                    btn.innerHTML = '<i class="fa-solid fa-check"></i>';
                    btn.classList.add('copied');
                    setTimeout(function () {
                        btn.innerHTML = '<i class="fa-regular fa-copy"></i>';
                        btn.classList.remove('copied');
                    }, 2000);
                };
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    navigator.clipboard.writeText(text).then(doSuccess).catch(function () {
                        try {
                            var ta = document.createElement('textarea');
                            ta.value = text;
                            ta.style.cssText = 'position:fixed;opacity:0;';
                            document.body.appendChild(ta);
                            ta.select();
                            document.execCommand('copy');
                            document.body.removeChild(ta);
                            doSuccess();
                        } catch (e2) {}
                    });
                } else {
                    try {
                        var ta = document.createElement('textarea');
                        ta.value = text;
                        ta.style.cssText = 'position:fixed;opacity:0;';
                        document.body.appendChild(ta);
                        ta.select();
                        document.execCommand('copy');
                        document.body.removeChild(ta);
                        doSuccess();
                    } catch (e2) {}
                }
            });
            pre.appendChild(btn);
        });

    } catch (e) {
        showError('Could not load this post.');
    }
}


/* ── Page initialiser — runs all fetches in parallel ──── */

function markCurrentNav() {
    var current = window.location.pathname.replace(/\.html$/, '').replace(/^\//, '') || 'index';
    document.querySelectorAll('.nav-link').forEach(function (link) {
        var page = link.getAttribute('href').replace(/\.html$/, '');
        if (page === current) {
            link.setAttribute('aria-current', 'page');
        }
    });
}

(function init() {
    markCurrentNav();
    var isHome      = !!document.getElementById('hp-projects');
    var isProjects  = !!document.getElementById('meanProjectsList');
    var isPubs      = !!document.getElementById('paperList');
    var isBlogs     = !!document.getElementById('blogList');
    var isBlogPost  = !!document.getElementById('blog-post-container');

    fetchSocial().catch(function () {});

    if (isHome) {
        Promise.all([
            fetchCertificates(),
            fetchHomepageProjects(),
            fetchHomepagePublications(),
            fetchHomepageBlogs()
        ]);
    }

    if (isProjects) {
        Promise.all([
            fetchMeanProjects().catch(function () {}),
            fetchProjects().catch(function () {}),
            fetchDatasets()
        ]);
    }

    if (isPubs)      fetchPublications();
    if (isBlogs)     fetchBlogs();
    if (isBlogPost)  fetchBlogPost();
})();
