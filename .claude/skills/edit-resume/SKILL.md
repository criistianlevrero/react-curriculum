---
name: edit-resume
description: Change resume (CV) content stored in Contentful - create a new CV, tailor the profile or subheading, reword or emphasize an experience, hide or add skills and projects, publish changes, export the PDF. Use whenever the user asks to modify what a resume says rather than how the site works.
---

# Edit resume content

Resume content lives in Contentful, not in the repo. Edit it with `npm run cms`, which wraps the Content Management API. Read [docs/content-model.md](../../../docs/content-model.md) for the model and the inheritance rules.

## Ground rules

- **Every write is a draft.** Publish the required entries in `dev` to make them visible for review through the Delivery API. Publishing anything on `master` requires explicit authorization.
- **Do not edit the default resume's blocks** unless the user explicitly wants every CV to change. To tailor one CV, create a variant.
- **Every content change starts in `dev`.** Always pass `--env dev`: commands default to `master`, independently of the app's environment variable. `master` must not be used for initial drafts. Wait for explicit approval of the actual version verified in `dev` before writing equivalent changes to `master`; approval of proposed text, a model or the CLI alone is insufficient. See [the environment workflow](../../../docs/content-model.md#contentful-environment-workflow).
- Never read `.env.local` or `.env.cma` or print tokens; the npm scripts load them.
- If the user's request is ambiguous about which CV, ask. `npm run cms -- list` shows them all.

## Workflow

1. **Inspect `dev`.** `npm run cms -- list --env dev`, then `npm run cms -- show <slug> --env dev`. `show` prints every block with its entry id, whether the list is own or inherited, and which blocks are replaced. `npm run cms -- entry <id> --env dev` prints the full fields of one entry, rich text included.
2. **Change `dev`.** Use the recipes below. Note every entry id the commands print.
3. **Verify `dev`.** Run `show <slug> --env dev` and `entry <id> --env dev` on the changed entries. Publish required blocks before their resume with `npm run cms -- publish <variantIds...> <resumeId> --env dev`; drafts are invisible to the Delivery API. Check `/cv/<slug>` (or `/`) with `VITE_CONTENTFUL_ENVIRONMENT=dev npm run dev`. For PDF verification, use `VITE_CONTENTFUL_ENVIRONMENT=dev npm run pdf -- <slug>`.
4. **Obtain approval of `dev`.** Show the verified result, quote the changed texts and wait for the user's explicit approval of that version before writing to `master`.
5. **Promote the approved changes.** Inspect the destination and apply the equivalent changes with `--env master` explicitly. Environments do not synchronize automatically; use the destination's entry references and carry all required blocks. Do not clone or replace an entire environment without separate authorization. Verify saved content against the approved version.
6. **Publish `master` with explicit authorization.** `npm run cms -- publish <masterVariantIds...> <masterResumeId> --env master`. Publish variants before the resume that references them. The user may approve promotion and publication together if both actions are explicit.
7. **Verify `master`.** Check the production URL and resolved content; verify the default resume remains unchanged when tailoring a variant. Local or PDF checks must explicitly use `VITE_CONTENTFUL_ENVIRONMENT=master` and do not replace the earlier review in `dev`.

## Recipes

### New CV for an application

```bash
npm run cms -- create-resume acme-frontend --title "Acme - Frontend" --based-on default --env dev
```

It starts identical to the default in `dev`. Slugs are lowercase words joined by dashes. It shows at `/cv/acme-frontend` in the environment where it is published. Complete the `dev` review before promoting to `master`.

### Tailor the profile or subheading

```bash
npm run cms -- show acme-frontend --env dev                     # find the personalData id
npm run cms -- variant acme-frontend <personalDataId> --set "subheading=Senior Frontend Engineer" --env dev
npm run cms -- set <newId> profile --file /path/profile.md --env dev
```

### Reword or emphasize an experience

```bash
npm run cms -- variant acme-frontend <projectId> --env dev
npm run cms -- set <newId> positionDescription --file /path/description.md --env dev
npm run cms -- set <newId> projectName "Lead frontend developer" --env dev
```

The variant keeps the company and year of the original, so it stays in the same place.

### Hide or add a skill or project

```bash
npm run cms -- remove acme-frontend projects <projectId> --env dev
npm run cms -- add acme-frontend qualifications <qualificationId> --env dev
```

The first change copies the inherited list into the CV, so later edits to the default list no longer reach it. Say so to the user. Projects are sorted by date automatically; qualifications keep the list order.

### Change something for every CV

Edit the original entry in `dev` (`set <originalId> ... --env dev`). Every CV that inherits it changes once it is published in that environment. Verify the affected CVs in `dev` and obtain approval before promoting the change to `master`.

## Rich text

`set ... --file` accepts:

- `.md` or `.txt`: a blank line starts a paragraph, lines starting with `- ` make a bullet list, `**text**` is bold.
- A Contentful rich text JSON document (starts with `{`), for anything richer. Get an example from `npm run cms -- entry <id>`.

Write a scratch file outside the repo for the text.

## Limits

`npm run cms` cannot delete entries, change pictures, links or companies, or edit the `es-AR` locale. Point the user to the Contentful web app for those. Changing the content model itself (new fields or types) is a code change: see the migrations section in `docs/content-model.md`.
