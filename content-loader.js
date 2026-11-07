// Loads the site's Markdown source files on static hosts such as GitHub Pages.
(() => {
    function appendInline(parent, text) {
        const pattern = /\[([^\]]+)\]\(([^)]+)\)/g;
        let cursor = 0;
        for (const match of text.matchAll(pattern)) {
            parent.append(document.createTextNode(text.slice(cursor, match.index)));
            const link = document.createElement("a");
            link.textContent = match[1];
            link.href = match[2];
            if (/^https?:/i.test(match[2])) {
                link.target = "_blank";
                link.rel = "noopener noreferrer";
            }
            parent.append(link);
            cursor = match.index + match[0].length;
        }
        parent.append(document.createTextNode(text.slice(cursor)));
    }

    async function loadMarkdown(element) {
        try {
            const response = await fetch(element.dataset.markdown);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const markdown = await response.text();
            const fragment = document.createDocumentFragment();
            for (const block of markdown.trim().split(/\n\s*\n/)) {
                const paragraph = document.createElement("p");
                appendInline(paragraph, block.replace(/\s*\n\s*/g, " ").trim());
                fragment.append(paragraph);
            }
            element.replaceChildren(fragment);
        } catch (error) {
            console.error(`Unable to load ${element.dataset.markdown}`, error);
        }
    }

    document.querySelectorAll("[data-markdown]").forEach(loadMarkdown);
})();
