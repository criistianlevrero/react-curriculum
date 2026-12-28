# Content model and multiple resumes

All resume content lives in Contentful. The site can show several resumes (CVs) that share most of their content: a new CV is usually the default one with a different profile text or a reworded experience.

## Contentful environment workflow

All Contentful work starts in `dev`: new resumes, content edits, qualifications, replacements and content model migrations. This keeps the complete result available for review without changing production. `master` is not a staging area, even when entries there remain drafts.

1. Inspect and make the agreed changes in `dev`. Always pass `--env dev` to `npm run cms`; its default is `master`, independently of `VITE_CONTENTFUL_ENVIRONMENT` in the app.
2. Publish the required blocks and resume in `dev` so the Delivery API can return them. Verify the actual page at `/cv/<slug>` with the app reading `dev` (`VITE_CONTENTFUL_ENVIRONMENT=dev npm run dev`), including content, language, ordering and inherited blocks. Checking the model or CLI alone is insufficient for a resume change.
3. Show the result and wait for the user's explicit approval of the version verified in `dev`. Approval of a plan or proposed text alone does not authorize skipping this review.
4. Only after that approval, apply the equivalent, scoped changes to `master`, using `--env master` explicitly. Check references in the destination environment and verify the saved content against the approved version. Publishing in `master` also requires explicit authorization; approval may cover promotion and publication together if stated clearly.
5. After publication, verify the production content and confirm that the default resume remains unchanged when only a variant was intended.

Contentful environments do not synchronize automatically. Promotion must carry the approved content and its required dependencies to `master`; it must not replace or clone an entire environment without separate authorization. Changing the app's environment variable is not a substitute for creating and reviewing the content in `dev`.

## Content types

| Type | Purpose | Key fields |
|---|---|---|
| `resume` | A CV. Composes the blocks below | `title`, `slug`, `isDefault`, `language`, `basedOn`, `personalData`, `qualifications`, `projects`, `replacements` |
| `personalData` | Name, subheading, profile text, contact, picture | `name`, `subheading`, `profile` (rich text), `motivationTitle` and `motivation` (optional section after the profile), `email`, `location`, `mediaLinks`, `profilePicture`, `replaces` |
| `qualifications` | One skill with a 1–5 rating | `name`, `description` (rich text), `rating`, `replaces` |
| `project` | One position or project inside a company | `entryTitle` (internal name), `projectName`, `year`, `company`, `positionDescription` (rich text), `allowPageBreak`, `replaces` |
| `company` | Employer with dates | `companyName`, `startDate`, `finishDate` |
| `mediaLinks` | Contact and social links of `personalData` | `linkLabel`, `url`, `iconId`, `iconWithLabel` |
| `siteStrings` | Global strings (fetched, currently unused) | `identifier`, `content` |

Locales: `en-US` (default, the only one the site reads) and `es-AR`.

A resume in another language is a separate resume with translated variants, written in the `en-US` locale. Its `language` field (`en` or `es`, empty means `en`) switches the site's own texts: section titles, month names and the `lang` attribute (`src/services/helpers.js`). Company names are content of `company` entries, which have no variants: duplicate the company in the web app and link it from the translated project.

## How a resume is resolved

`src/services/resume.js` turns the GraphQL result into what the page renders:

1. **Inheritance.** For `personalData`, `qualifications` and `projects`, the resume uses its own value when it has one, otherwise the value of `basedOn`. A list is inherited or replaced as a whole: if a resume sets its own `projects`, none of the base projects are inherited.
2. **Replacements.** Every entry in `replacements` has a `replaces` field pointing at an original block. Wherever the original appears in the resolved resume, the replacement is shown instead, in the same position.
3. **Unpublished links are dropped.** The Delivery API returns `null` for draft or archived entries, so they silently disappear.
4. **Experience grouping.** Projects are grouped by their `company`. Companies are sorted by `startDate` descending and projects by `year` descending, so the order of the `projects` list does not matter. Qualifications keep the order of their list.

Inheritance is one level deep: the query fetches `basedOn` but not the base's own `basedOn`, so always base new resumes on the default one.

### Routing

- `/` shows the resume with `isDefault = true`. Keep exactly one.
- `/cv/<slug>` shows the resume with that slug, or "Resume not found".

## Common changes

`npm run cms` covers all of these. The agent workflow is in [`.claude/skills/edit-resume/SKILL.md`](../.claude/skills/edit-resume/SKILL.md).

| Goal | How |
|---|---|
| New CV, identical to the default | `npm run cms -- create-resume <slug> --title "<title>" --based-on default --env dev`, then publish in `dev` for review |
| Different profile or subheading | `variant <slug> <personalDataId> --env dev`, then `set` the fields on the new entry with `--env dev` |
| Reword or emphasize one experience | `variant <slug> <projectId> --set projectName=... --env dev`, then `set <newId> positionDescription --file text.md --env dev` |
| Hide an experience or skill | `remove <slug> projects <id> --env dev` (copies the base list first) |
| Change the default resume itself | Edit the original entries in `dev` first: every resume that inherits them changes too; follow the environment workflow before touching `master` |

## Migrations

The content model is versioned in `migrations/` and applied with [contentful-migration](https://github.com/contentful/contentful-migration):

```bash
npm run migrate -- dev migrations/03-something.cjs   # try on the sandbox
npm run migrate -- master migrations/03-something.cjs  # only after explicit approval of dev
```

| File | Change |
|---|---|
| `01-create-resume.cjs` | Adds `resume` and the `replaces` field on `personalData`, `qualifications` and `project` |
| `02-seed-default-resume.cjs` | Creates the `default` resume from the pre-existing content. Skips if it exists |
| `03-add-resume-language.cjs` | Adds `language` to `resume` |
| `04-add-personal-data-motivation.cjs` | Adds `motivationTitle` and `motivation` to `personalData` |

Rules for new migrations:

- Number them and never edit one that already ran on `master`.
- Run them on `dev` first, update the query and `resolveResume` as needed, check the site against `dev` (`VITE_CONTENTFUL_ENVIRONMENT=dev`), and obtain explicit approval of that result before running on `master` and deploying the code that needs them.
- The `dev` environment started as a clone of `master` and drifts over time. Inspect differences before applying changes; recreating it from `master` requires separate authorization because it replaces development work. The Delivery API key must list `dev` among its environments to read it.

## Design decision

Each resume could list all its blocks explicitly. That is simpler to read, but creating a CV would mean selecting every block again. Inheritance plus replacements keeps a new CV down to the few blocks that differ, and editing a shared block updates every CV that uses it.
