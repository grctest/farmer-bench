# Schema-version migration gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/11-schema-version-migration-gate-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, and only on the read side. The run-evidence Records tab shows a version badge (`schema {schemaVersion} / {latestSchemaVersion}`) and a clear plain-language refusal — "A save from a newer schema is refused rather than read with guessed fields" (`src/_astro/src/islands/RunDetail.tsx:887-912`; `src/_elysia/app/src/protocol.ts:825-827`). The wire carries a schema-version constant (`src/_elysia/app/src/protocol.ts:40,47`; `src/_elysia/app/src/sessions/manager.ts:89,396`) and the runs route reads it from the store (`src/_elysia/app/src/routes/runs.ts:785`). What is absent is the entire opening experience: no Open Farm dialog with a version card, no migration steps or rows-read log, no future-save read-only action, no per-read/commit gate verdict, no backup notice, no "updating your save" copy, and no version report export. The player can see *that* a save is too new, but cannot walk a legacy save forward through migrations.

## What the prompt asks for

- Store current schema version and latest supported version before opening a farm.
- Legacy stores run migrations in order before any snapshot is read; every row read after migration.
- Future stores are rejected or opened read-only, never silently accepted or downgraded.
- The v5 watermark gate is crossed only after migration; no legacy row bypasses it.
- Every read and commit entry point consults the version gate with a visible verdict.
- A migration log with each step, rows touched, from/to and result.
- Open dialog preview: version path (4 → 5), backup location and rows expected, before Continue.
- Receipt after open: each step, rows touched, final version and where the backup is.
- A "not published"/"unavailable" version state, never "current" by default.
- Disabled Continue with a visible reason; keyboard tab order, 44 px targets and 360 px stacked log.

## Current UX support

Legend: yes = a designed player-facing surface exists; partial = raw or partial data is shown; no = nothing in the frontend. Guided Farm = `GameScreen`/`OfficeDialog`; Manual = `PlayScreen`; AI cockpit = `AIScreen`/`JobList`; Evidence = `RunDetail`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Current vs latest supported version visible | partial | partial | no | `src/_astro/src/islands/RunDetail.tsx:887-896`; `src/_elysia/app/src/protocol.ts:826-827` |
| Future save refused / read-only | partial | no | no | Refusal sentence at `src/_astro/src/islands/RunDetail.tsx:906-912`; no read-only action |
| Version path preview before Continue | no | no | no | No Open Farm dialog; `src/_astro/src/components/game/start-farm-screen.tsx:192` lists sessions only |
| Migration steps and rows touched | no | no | no | No migration log component anywhere in `src/_astro/src` |
| Gateway crossed after migration | no | no | no | No gate row or watermark verdict in the frontend |
| Per-read/commit gate verdict | no | no | no | `BoundaryCard` says reload "validates the saved state but records no verdict" (`src/_astro/src/components/game/integrity-desk.tsx:290-293`) |
| Backup notice and original unchanged | no | no | no | No backup surface in the frontend |
| Store version on the wire | yes | yes | yes | `src/_elysia/app/src/protocol.ts:40,47,543`; `src/_elysia/app/src/sessions/manager.ts:89,396` |
| Runs route reads version from store | no | no | no | `src/_elysia/app/src/routes/runs.ts:785` (server-only; no player surface) |
| "No free slot"/failed step recovery | no | no | no | No failed-step UI; nearest pattern is generic `ErrorState` (`src/_astro/src/components/common/states.tsx`) |
| Unavailable version shown as "unavailable" | no | no | no | `src/_astro/src/game/format.ts:57-58` provides the vocabulary; no version-specific use |
| Continue disabled with visible reason | no | no | no | No Continue control; generic `disabled={!action.available}` with `title={reason}` (`src/_astro/src/components/game/integrity-desk.tsx:1820-1828`) |
| Version report export | no | no | no | "Report" copies a finding (`src/_astro/src/components/game/integrity-desk.tsx:1298-1304`); no version report |
| Plain words before "migration" | partial | no | no | `RunDetail.tsx:908-911` says "this build writes X" but never "updating your save" |

## Gaps

- **No Open Farm dialog.** `StartFarmScreen` offers "Continue a farm" via `SessionList` (`src/_astro/src/components/game/start-farm-screen.tsx:192`); no version card, version path or backup location is shown before a farm is opened.
- **No migration log.** A grep across `src/_astro/src` finds no step list, rows-touched count or from/to version row. The only version display is a badge in the run-evidence Records tab (`src/_astro/src/islands/RunDetail.tsx:887-896`).
- **No read-only path for a future save.** The refusal sentence exists (`RunDetail.tsx:906-912`) but offers no "Read-only" button, so the player cannot inspect a future save even though the engine supports refusal.
- **No per-read/commit gate verdict.** `BoundaryCard` says reload "validates the saved state but records no verdict" (`src/_astro/src/components/game/integrity-desk.tsx:291-293`), which is the honest current state; the prompt wants a verdict row per door.
- **No backup notice.** `sessions/manager.ts` handles schema-version checks server-side (`src/_elysia/app/src/sessions/manager.ts:89,396`), but no backup location or "original unchanged on failure" copy reaches the UI.
- **Version constants are server-side only.** `SCHEMA_VERSION` appears in `src/_elysia/app/src/protocol.ts:40,47` and `src/_elysia/app/src/errors.ts:51,63`; the client only sees the two numbers in `RunIntegrityView` (`protocol.ts:826-827`).
- **"Unavailable" is unused for version.** `src/_astro/src/game/format.ts:57-58` models an unavailable value, but the version badge has no third state — a missing version would render as a blank, exactly the failure the prompt names.

## Proposed UX

- **Open Farm dialog (reuse Records / More Tools):** before opening, show the save's version, the latest supported version and the migration path (4 → 5) in plain words ("updating your save"), with the backup location and expected rows. Continue stays disabled with "waiting for the version check" underneath until the check returns.
- **Migration log:** after open, keep a step list (from, to, step name, rows touched, result) with a final version and the backup location, until dismissed. A step that fails leaves the original unchanged and says so.
- **Future save card:** show the save version and supported version with a "Read-only — inspect without playing" action and no play button.
- **Gate rows:** on each read and commit row, show "gate checked — rows N–M" or "not published" with a reason; never a green badge without a verdict.
- **Receipt and export:** the migration log stays as the receipt; a version report (path and rows read after each step) is copyable text.
- **Empty state:** "No save yet. Your first save will record its version."
- **AI cockpit:** brief store-open and commit rows with the version verdict; no celebration for a migration.

## Data and server needs

- Publish an open-save version projection: `saveVersion`, `latestSupportedVersion`, `migrationPath[]`, `backupLocation`, `expectedRows`, `canPlay` / `readOnlyReason`.
- Publish a migration log with `from`, `to`, `stepName`, `rowsTouched`, `result` and a final version.
- Publish a gate verdict per read/commit entry point with the guarded row range; extend the existing `RunIntegrityView` (`src/_elysia/app/src/protocol.ts:825-843`) rather than inventing a parallel source. Reuse the server's `readSchemaVersion` (`src/_elysia/app/src/routes/runs.ts:785`).
- Add a read-only open route and a practice-copy migration route so the original is never overwritten.
- Add an `unavailable` version state with a last-updated time, using the existing `format.ts:57-58` vocabulary.
- Privacy: save paths/backup locations are operator-facing; no personal data should be published.

## Accessibility

- Version numbers are plain text with the words "save version" and "supported version"; plain words ("updating your save") come before "migration".
- The migration log is a keyboard list; each step opens for its row count; current, legacy, future and failed are icon + word, never colour alone.
- Keyboard path: version badge opens the gate card, Tab reaches Read-only and Continue, Escape closes the dialog and returns focus to the save row.
- Reduced motion: steps check off without a progress animation; sound is opt-in (one soft chime at completion) with a visual twin.
- At 360 px the migration log stacks step name over row count with no horizontal scroll; Read-only and Continue are 44 px targets whose names include the save version; axe is clean.

## Player mental model and learnability

- **Prerequisites:** the student knows a save file has a format that can change between game versions.
- **Likely misconception:** an old save just works. The preview says it migrates forward first; today the only signal appears *after* a run already exists (`RunDetail.tsx:906-912`), which is too late to teach.
- **First success:** opening an old save and watching each migration step complete.
- **Teaching order:** version badge → legacy open → migration log → future save → commit gate.
- **Safe practice:** open a copy; the original is backed up before any step.

## Usability risks

- **A future save opens and corrupts** — prevention: refusal or read-only with a clear label (`RunDetail.tsx:906-912` states refusal); recovery: restore the backup.
- **A row is read before migration** — prevention: log read counts per step; recovery: file the finding.
- **Migration is silent** — prevention: preview and step log; recovery: the version report.
- **Trust risk: a version badge that does not reflect the store** — prevention: read from the store and show its source (`routes/runs.ts:785` is the source); recovery: report the mismatch.
- **Continue is disabled with no visible reason** — prevention: reason under the button ("waiting for the version check"); recovery: retry.
- **A missing version reads as current** — prevention: "unavailable" occupies the version slot (`src/_astro/src/game/format.ts:57-58`); recovery: re-read from the store and show the last update time.

## Emotional experience and pacing

- **Before:** cautious — old saves are where data goes missing.
- **During:** patient as each step reports; the dialog stays calm at level 1.
- **After:** confident when the log is complete and the farm opens.
- **Peak and ending:** the peak is the final step completing; the ending is a version report with no gaps.

## Juice and feedback moments

- **Migration completes** (level 2): steps check off in order; reduced motion: static list; sound: one soft chime, opt-in.
- **Future save refused** (level 1): a calm card with the two versions; reduced motion: instant; sound: none.
- **Commit after migration** (level 1): a version stamp on the commit row; reduced motion: same; sound: none.

## Open questions

- Should students see version numbers, or only "updating your save"?
- Should a future save ever be playable, or always read-only?
- How long should backups be kept, and where are they shown?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The store version and latest supported version are visible before opening.
- [ ] A legacy store migrates forward before any row is read.
- [ ] A future store is refused or opened read-only, never silently accepted.
- [ ] Every read and commit shows a version-gate verdict.
- [ ] A failed migration leaves the original save unchanged.
- [ ] The Open dialog shows the save version, the supported version and the migration path before Continue.
- [ ] Continue is disabled with a visible reason until the version check returns.
- [ ] A future save offers read-only inspection and never a play button.
- [ ] Every read and commit row shows the gate verdict and the row range it guarded.
- [ ] A test would fail if a row were read before its migration step.

## Core dependencies (out of scope)

- Schema version reading, the migration table and the snapshot watermark gate are engine authority (`src/farmbench`); the UI displays the version path and the gate verdict.
- The backup and restore of the original save belong to the store; the UI only says where it is.
- The open dialog, migration log, gate rows and version report need server publication; today only two numbers and a refusal sentence are projected (`src/_astro/src/islands/RunDetail.tsx:887-912`).
- If the store does not publish a version, the badge keeps an honest unavailable state.
