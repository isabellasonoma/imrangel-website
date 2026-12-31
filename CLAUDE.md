# imrangel-website

Personal portfolio and photo journal: an Astro static site. `README.md` is the full guide.

- `npm run dev` → http://localhost:4321/ (hosted at imrangel.com on GoDaddy; see README, Deployment). Also `npm run build`,
  `npm run check` (type-check) and `npm run images` (image pipeline, needs Python + Pillow).
- Content is data, presentation is components: galleries in `src/data/journal.ts`, projects in
  `src/data/projects.ts`. Alt text is required.
- Context docs go in `CONTEXT/` (none yet).
