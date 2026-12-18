// Loads the site's Markdown source files on static hosts such as GitHub Pages.
(() => {
    function appendInline(parent, text) {
        const pattern = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)]+)\)/g;
        let cursor = 0;
        for (const match of text.matchAll(pattern)) {
            parent.append(document.createTextNode(text.slice(cursor, match.index)));
            if (match[1] !== undefined) {
                const strong = document.createElement("strong");
                appendInline(strong, match[1]);
                parent.append(strong);
            } else {
                const link = document.createElement("a");
                appendInline(link, match[2]);
                link.href = match[3];
                if (/^https?:/i.test(match[3])) {
                    link.target = "_blank";
                    link.rel = "noopener noreferrer";
                }
                parent.append(link);
            }
            cursor = match.index + match[0].length;
        }
        parent.append(document.createTextNode(text.slice(cursor)));
    }

    // Images: Obsidian embeds ![[photo.png]] resolve to external/photo.webp (the site's image
    // folder and format); standard ![alt](path) is used as written.
    const imagePattern = /!\[\[([^\]|]+)(?:\|[^\]]*)?\]\]|!\[([^\]]*)\]\(([^)]+)\)/g;

    function createFigure(match) {
        const figure = document.createElement("figure");
        figure.className = "content-figure";
        const image = document.createElement("img");
        image.loading = "lazy";
        image.decoding = "async";
        if (match[1] !== undefined) {
            const base = match[1].trim().replace(/\.[^.]+$/, "");
            image.src = `external/${encodeURIComponent(base)}.webp`;
            image.alt = base.replace(/[-_]+/g, " ");
        } else {
            image.src = match[3].trim();
            image.alt = match[2];
        }
        figure.append(image);
        return figure;
    }

    function renderMarkdown(markdown) {
        const fragment = document.createDocumentFragment();
        for (const rawBlock of markdown.trim().split(/\n\s*\n/)) {
            const figures = [...rawBlock.matchAll(imagePattern)].map(createFigure);
            const block = rawBlock.replace(imagePattern, "");
            const lines = block.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
            const heading = lines[0]?.match(/^(##|###)\s+(.+)$/);
            if (heading && lines.length === 1) {
                const element = document.createElement(heading[1] === "##" ? "h2" : "h3");
                appendInline(element, heading[2]);
                fragment.append(element);
            } else if (lines.length && lines.every(line => /^[-*]\s+/.test(line))) {
                const list = document.createElement("ul");
                for (const line of lines) {
                    const item = document.createElement("li");
                    appendInline(item, line.replace(/^[-*]\s+/, ""));
                    list.append(item);
                }
                fragment.append(list);
            } else if (lines.length) {
                const paragraph = document.createElement("p");
                appendInline(paragraph, lines.join(" "));
                fragment.append(paragraph);
            }
            fragment.append(...figures);
        }
        return fragment;
    }

    async function loadMarkdown(element) {
        try {
            const response = await fetch(element.dataset.markdown);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            element.replaceChildren(renderMarkdown(await response.text()));
        } catch (error) {
            console.error(`Unable to load ${element.dataset.markdown}`, error);
        }
    }

    window.siteMarkdown = { render: renderMarkdown };
    document.querySelectorAll("[data-markdown]").forEach(loadMarkdown);
})();
