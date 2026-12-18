# Ethan Labbe - Portfolio

Static HTML/CSS portfolio for GitHub Pages. No build step is required.

- `index.html`: About/home page.
- `projects.html`: project index; each project has its own HTML page.
- `contact.html` and `contact.js`: contact links and email-copy behavior.
- `style.css`: shared typography, layout, and light/dark theme colors.
- `theme.js`: theme toggle and saved preference.
- `external/`: images, research posters, and the currently linked resume.
- `content/writings/`: human-written posts, listed in the Writing section of `projects.html` and shown on `writing.html?post=<file name>` by `writings.js`. Put the date (`YYYY-MM-DD`) on the first line, optionally a `# Title` line, then the text; without a title line the file name becomes the title. The list comes from the GitHub API for the pushed `main` branch, so a new post appears once it is pushed. Images use Obsidian embeds (`![[photo.png]]`), which load `external/photo.webp`, so convert each new image to webp in `external/` under the same name.- `content/`: Markdown source for the About, Contact, and project descriptions. `content-loader.js` fetches these files in the browser and renders their paragraphs and inline links on the corresponding pages.

Resume revision drafts are in `output/` and local tooling in `tmp/`; both are ignored by Git and should not be deployed. The public resume at `external/Ethan_Labbe_Resume.pdf` is the revised one-page version. The prior version is backed up locally under ignored `output/pdf/Ethan_Labbe_Resume_Original_Private.pdf`; do not deploy that backup.


