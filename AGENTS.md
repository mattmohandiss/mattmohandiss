# Portfolio

- Static Astro site deployed from `master` to GitHub Pages behind Cloudflare. Edit `src/` and `public/`; `dist/` is generated.
- Keep the homepage to the introduction, project grid and contact links. Follow the system theme. Public tiles open the existing playable demo or GitHub in a new tab; use notes for projects without a public destination.
- Edit project data in `src/portfolio.ts`, illustrations in `src/Artwork.astro` and résumé content in `src/career.ts`.
- Run `direnv allow` after cloning, `just setup` to install dependencies and `just check` before handing off changes.
- For visual changes, check mobile and desktop in light and dark modes. For résumé changes, verify one-page A4 and US Letter print previews.
