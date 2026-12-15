# Good Life Circles website

A simple static site for Good Life Circles, David Wetherow's method, from the Star Raft Project, published with GitHub Pages.

## Editing

Every page is a Markdown file (`index.md`, `about.md`, `roles/family.md`, ...). Edit a file on GitHub (pencil icon), commit, and the site rebuilds in a minute or two.

- Menu: `nav` in `_config.yml`.
- Page frame (header, footer): `_layouts/default.html`.
- Colours and fonts: `assets/style.css`.
- New page: copy an existing `.md` file, change `title` and `permalink`, and add it to `nav` if it should be in the menu.

## Address

The site is configured for `https://david-wetherow.github.io/star-raft/` (`baseurl: /star-raft`).
To move to a custom domain: in Settings > Pages, enter the domain; at the domain registrar, add the DNS records GitHub shows; then set `baseurl: ""` and `url:` to the new domain in `_config.yml`.

## Privacy

Photos and plans from real people's PATH sessions are not published here without their permission.
