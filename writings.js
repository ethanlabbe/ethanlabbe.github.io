// Writing: lists dated Markdown files from content/writings and renders a single post.
// Post format: first line is the date (YYYY-MM-DD), an optional "# Title" line, then the text.
// Without a "# Title" line the title comes from the file name (my-post.md -> My Post).
(() => {
    const folder = "content/writings";
    const listingUrl = `https://api.github.com/repos/ethanlabbe/ethanlabbe.github.io/contents/${folder}?ref=main`;
    const cacheKey = "writing-files";
    const cacheMs = 10 * 60 * 1000;

    function titleFromSlug(slug) {
        return slug.replace(/^\d{4}-\d{2}-\d{2}-/, "").split(/[-_]+/)
            .map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
    }

    function parsePost(slug, markdown) {
        const lines = markdown.replace(/^\uFEFF/, "").split(/\r?\n/);
        let date = null;
        let title = titleFromSlug(slug);
        while (lines.length && !lines[0].trim()) lines.shift();
        const dateMatch = lines[0]?.trim().match(/^(?:date:\s*)?(\d{4})-(\d{2})-(\d{2})$/i);
        if (dateMatch) {
            date = new Date(Number(dateMatch[1]), Number(dateMatch[2]) - 1, Number(dateMatch[3]));
            lines.shift();
        } else {
            const fileDate = slug.match(/^(\d{4})-(\d{2})-(\d{2})-/);
            if (fileDate) date = new Date(Number(fileDate[1]), Number(fileDate[2]) - 1, Number(fileDate[3]));
        }
        while (lines.length && !lines[0].trim()) lines.shift();
        const titleMatch = lines[0]?.trim().match(/^#\s+(.+)$/);
        if (titleMatch) {
            title = titleMatch[1];
            lines.shift();
        }
        return { slug, date, title, body: lines.join("\n") };
    }

    function formatDate(date) {
        return date ? date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : "";
    }

    async function fetchPost(slug) {
        const response = await fetch(`${folder}/${slug}.md`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return parsePost(slug, await response.text());
    }

    // Local preview: unpushed files are not on GitHub yet, so read the dev server's folder listing.
    async function listLocalSlugs() {
        const response = await fetch(`${folder}/`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const page = new DOMParser().parseFromString(await response.text(), "text/html");
        return [...page.querySelectorAll("a[href]")]
            .map(link => decodeURIComponent(link.getAttribute("href").split("/").pop()))
            .filter(name => /\.md$/i.test(name))
            .map(name => name.replace(/\.md$/i, ""));
    }

    // On the live site the GitHub API is the only listing; on a local preview the folder
    // listing shows unpushed posts, with the API as a backup if the dev server has no listing.
    async function listSlugs() {
        if (location.protocol === "file:") throw new Error("Open the site through a local server, not as a file");
        const sources = location.hostname.endsWith("github.io") ? [listGitHubSlugs] : [listLocalSlugs, listGitHubSlugs];
        let lastError;
        for (const source of sources) {
            try {
                const slugs = await source();
                if (slugs.length) return slugs;
            } catch (error) { lastError = error; }
        }
        if (lastError) throw lastError;
        return [];
    }

    async function listGitHubSlugs() {
        try {
            const cached = JSON.parse(sessionStorage.getItem(cacheKey) || "null");
            if (cached && Date.now() - cached.time < cacheMs) return cached.slugs;
        } catch { /* Cache is optional. */ }
        const response = await fetch(listingUrl, { headers: { Accept: "application/vnd.github+json" } });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const slugs = (await response.json())
            .filter(item => item.type === "file" && /\.md$/i.test(item.name))
            .map(item => item.name.replace(/\.md$/i, ""));
        try { sessionStorage.setItem(cacheKey, JSON.stringify({ time: Date.now(), slugs })); } catch { /* Optional. */ }
        return slugs;
    }

    async function renderList(list) {
        try {
            const results = await Promise.allSettled((await listSlugs()).map(fetchPost));
            const posts = results.filter(result => result.status === "fulfilled").map(result => result.value)
                .sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0));
            if (!posts.length) {
                list.innerHTML = '<li class="writing-status">Nothing posted yet.</li>';
                return;
            }
            list.replaceChildren(...posts.map(post => {
                const item = document.createElement("li");
                const link = document.createElement("a");
                link.className = "project-link writing-link";
                link.href = `writing.html?post=${encodeURIComponent(post.slug)}`;
                const name = document.createElement("span");
                name.className = "project-name";
                name.textContent = post.title;
                link.append(name);
                if (post.date) {
                    const time = document.createElement("time");
                    time.className = "writing-date";
                    time.dateTime = post.date.toISOString().slice(0, 10);
                    time.textContent = formatDate(post.date);
                    link.append(time);
                }
                item.append(link);
                return item;
            }));
        } catch (error) {
            console.error("Unable to list writing", error);
            list.innerHTML = '<li class="writing-status">Writing could not be loaded right now.</li>';
        }
    }

    async function renderPost(article) {
        const slug = new URLSearchParams(location.search).get("post") || "";
        const heading = article.querySelector("h1");
        const eyebrow = article.querySelector(".eyebrow");
        const body = article.querySelector(".markdown-content");
        try {
            if (!/^[\w-]+$/.test(slug)) throw new Error("Missing or invalid post name");
            const post = await fetchPost(slug);
            heading.textContent = post.title;
            document.title = `${post.title} | Ethan Labbe`;
            if (post.date) eyebrow.textContent = `Writing \u00b7 ${formatDate(post.date)}`;
            body.replaceChildren(window.siteMarkdown.render(post.body));
        } catch (error) {
            console.error(`Unable to load writing "${slug}"`, error);
            heading.textContent = "Not found";
            body.textContent = "This piece of writing could not be found.";
        }
    }

    const list = document.querySelector("[data-writing-list]");
    if (list) renderList(list);
    const article = document.querySelector("[data-writing-post]");
    if (article) renderPost(article);
})();
