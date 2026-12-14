# Schema-version migration gate farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/11-schema-version-migration-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the run store migrates forward from v1 to v10 in order and refuses any store newer than the supported schema on both read and write opens, but the player never sees a version badge, a migration log, a future-save card, a per-commit gate verdict, a backup notice or a version report.

## What the prompt asks for

- The store's current schema version and the latest supported version shown before opening.
- A legacy store running its migrations in order before any snapshot is read.
- A store newer than the latest supported version rejected or opened read-only, never accepted.
- The watermark gate crossed only after migration; a legacy row cannot bypass it.
- Every read and commit entry point consulting the version gate.
- A migration log with each step, rows touched and the result.
- A migration preview and confirmation, plus a backup of the original save.
- A failed migration leaving the original save unchanged, and an unavailable version never shown as "current".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Version badge (current + supported) | no | no | no | No version field on `SessionView`, `RunManifestView` or `HealthView` (`protocol.ts:572-600`, `156-165`, `67-79`) |
| Migrate forward before reading | yes (engine) | yes (engine) | yes (engine) | Writable opens call `migrate` before any read (`run-store.ts:304-312`, `820-856`) |
| Refuse a future store | yes (engine) | yes (engine) | yes (engine) | `migrate` throws when version > latest (`run-store.ts:826-830`); `assertCurrentSchema` repeats it for read-only (`863-868`) |
| Watermark gate after migration | yes (engine) | yes (engine) | yes (engine) | v5 adds posting/event watermarks (`migrations.ts:114-125`); read/update in `snapshot-storage.ts:110-140` |
| Every read/commit consults the gate | partial | partial | partial | Read-only opens assert at open (`run-store.ts:306-308`); no per-read or per-commit verdict is surfaced |
| Migration log (steps, rows, result) | no | no | no | Steps live only as code branches (`run-store.ts:830-855`); no log artifact or UI |
| Backup notice | no | no | no | Migrations run in place inside transactions (`run-store.ts:831-855`); no backup is copied |
| Future save card / read-only button | no | no | no | The RangeError text is the only signal (`run-store.ts:863-876`); no dedicated card |
| Version report export | no | no | no | No route or action |
| Empty state | no | no | no | No surface to carry one |
| Honest "unavailable" version | no | no | no | No version surface exists to be honest about |

Legend: yes = fully supported today; partial = some evidence or engine backing but no complete player-facing path; no = nothing in the dashboard.

## Gaps

- The only player-facing version information is an error string. `migrate` throws `run store schema N is newer than supported schema M` (`run-store.ts:826-830`), and `assertCurrentSchema` throws either that or `run store schema N must be migrated to M before read-only access` (`859-876`).
- Nothing maps those errors to a friendly code: `STORE_SCHEMA` is declared (`protocol.ts:13`) and given status 409 (`errors.ts:17`), but no route ever throws it, so the error reaches the UI as a generic alert. `ErrorState` only appends `(code, requestId)` for `ApiClientError` (`states.tsx:93-110`).
- A legacy store cannot be inspected read-only: `inspectRun` opens with `readonly: true` (`run-manager.ts:185`), which calls `assertCurrentSchema` and refuses an old schema instead of migrating it (`run-store.ts:304-308`, `859-876`). The prompt's "open read-only for inspection" of a future save is therefore not implemented either - the open simply fails.
- There is no backup. The prompt's preview promises "A backup will be kept", but `migrate` runs each step in a SQLite transaction with no file copy (`run-store.ts:831-855`), and the store runs in WAL mode (`run-store.ts:307-309`).
- Migration steps are invisible even though they do real work: v3 normalizes records, v5 backfills state hashes, v8 backfills opening states (`run-store.ts:831-848`; `migrations.ts:95`, `114-125`, `156-169`).
- Row counts touched per step are never recorded, so the migration log's most useful column does not exist in the data.
- The v5 watermark gate is an internal dedup mechanism for posting and event evidence (`migrations.ts:114-125`; `snapshot-storage.ts:110-140`) and is never named to the player; the prompt's "legacy row cannot bypass it" has no observable verdict.
- No version is carried on the run manifest or the session view (`protocol.ts:156-165`, `572-600`), so neither the game header nor the Runs detail can show which format a save uses.
- `get_balance_sheet` reports period status (`finance-tax.ts:439-470`), not store schema, so even the finance surface cannot answer "what version is this save?".

## Proposed UX

- **Open Farm version card** at the top of the open dialog: `Save version 4 · supported 5`, with a status word - current, updating, or newer - and an icon per status. Version numbers are plain text, never a badge alone.
- **Migration preview** on Continue: "This save will be updated from version 4 to 5. A backup is kept at <path>." with Confirm and Cancel; the word "updated" comes before "migration".
- **Migration log** after confirm: one row per step - from, to, step name, rows touched, and done or failed - with a final "Now at version 5" line. A failed step shows "Your original save is unchanged" and a Retry and Restore backup pair.
- **Future save card**: "This save is from version 7; this game supports 5." with an "Open read-only" button that leads to the Runs/records inspection path and never to play.
- **Gate row** on each phase commit: a small version stamp with pass or blocked, and the row range it guarded behind a disclosure.
- **Backup notice** on the store panel: where the untouched original is kept, with an age and a Restore action.
- **Primary flow:** open an old save -> read the version card -> preview -> confirm -> watch steps check off -> commit a phase with the gate stamp -> export the version report.
- **Plain words first:** "Updating your save" as the heading, with "migration" in the log's step names.
- **Empty state:** "No save yet. Your first save will record its version."

## Data and server needs

- Expose the store schema version and the supported version through `HealthView` (`protocol.ts:67-79`) or a small `/api/store/version` route; `readSchemaVersion` already exists inside `run-store.ts`.
- A migration log artifact written by `migrate` (`run-store.ts:820-856`) with step name, from, to, rows touched and result, read by a route and rendered in the open dialog.
- A degraded read-only open for newer stores that catches the RangeError and returns a version view instead of failing (`run-store.ts:863-876`).
- Map store schema errors to `STORE_SCHEMA` in the Elysia error layer so the code exists in the envelope (`errors.ts:17`; currently unused).
- A backup copy of `run.sqlite` before migration, and a restore action; the store owner is the right place (`run-store.ts:831-855`).
- A version stamp on `TurnResultView` or the commit receipt (`protocol.ts:1231-1238`).
- An export route for the version path and rows read after each step.

## Accessibility

- Version numbers are plain text with the words "save version" and "supported version" beside them, never a bare number.
- The migration log is a keyboard list; each step opens for its row count and result.
- Current, updating, newer and failed are icon + word, never colour alone.
- Reduced motion: steps check off without a progress animation; sound is opt-in.
- The open dialog traps focus and restores it to the Open button on close.
- A failed step's Retry and Restore are reachable in reading order, and the error text is announced with `role="alert"`.

## Player mental model and learnability

- **Prerequisites:** the student knows a save file has a format that can change between game versions.
- **Likely misconception:** "An old save just works." The preview says it is updated forward first, and a future save is refused with both versions shown.
- **First success:** opening an old save and watching each step report done before the farm appears.
- **Teaching order:** version card -> old save open -> migration log -> future save -> commit gate.
- **Safe practice:** open a copy; the original is backed up before any step, and read-only inspection never migrates.

## Usability risks

- **A future save opens and corrupts the season** - prevention: refusal or read-only with a clear label; recovery: restore the backup.
- **A row is read before migration** - prevention: the migration log shows read counts per step; recovery: file the finding with the version report.
- **Migration is silent** - prevention: the preview and the step log; recovery: the exported version report.
- **Trust risk: a version badge that does not reflect the store** - prevention: the value is read from the store and shown with its source ("read from the save"); recovery: report the mismatch instead of guessing.

## Emotional experience and pacing

- **Before:** cautious - old saves are where data goes missing.
- **During:** patient as each step reports its rows and result.
- **After:** confident when the log is complete and the farm opens at the expected version.
- **Peak and ending:** the peak is the final step completing; the ending is a version report with no gaps. Remove the silent-upgrade dread.

## Juice and feedback moments

- **Migration completes** (level 2): steps check off in order and the last line reads "Now at version 5"; reduced motion: static list; sound: one soft chime, opt-in.
- **Future save refused** (level 1): a calm card with both versions; reduced motion: instant; sound: none.
- **Commit after migration** (level 1): a version stamp on the commit row; reduced motion: same; sound: none.

## Open questions

- Should students see version numbers, or only "updating your save"?
- Should a future save ever be playable, or always read-only?
- How long should backups be kept, and where are they shown?
- Does the game need a per-commit gate stamp, or is one version card per session enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The store version and latest supported version are visible before opening.
- [ ] A legacy store migrates forward before any row is read.
- [ ] A future store is refused or opened read-only, never silently accepted.
- [ ] Every read and commit shows a version-gate verdict.
- [ ] A failed migration leaves the original save unchanged.

## Core dependencies (out of scope)

- Schema version reading, the migration table and the snapshot watermark gate are engine authority (`migrations.ts:12-205`, `run-store.ts:820-876`); the UI displays the version path and the gate verdict.
- The backup and restore of the original save belong to the store; the UI only says where it is.
- If the store does not publish a version, the badge keeps an honest unavailable state.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The only player-facing version information is an error string. `migrate` throws `run store schema N is newer than supported schema M` (`run-store.ts:826-830`), and `assertCurrentSchema` throws either that or `run store schema N must be migrated to M before read-only access` (`859-876`).
  - Nothing maps those errors to a friendly code: `STORE_SCHEMA` is declared (`protocol.ts:13`) and given status 409 (`errors.ts:17`), but no route ever throws it, so the error reaches the UI as a generic alert. `ErrorState` only appends `(code, requestId)` for `ApiClientError` (`states.tsx:93-110`).
  - A legacy store cannot be inspected read-only: `inspectRun` opens with `readonly: true` (`run-manager.ts:185`), which calls `assertCurrentSchema` and refuses an old schema instead of migrating it (`run-store.ts:304-308`, `859-876`). The prompt's "open read-only for inspection" of a future save is therefore not implemented either - the open simply fails.
  - There is no backup. The prompt's preview promises "A backup will be kept", but `migrate` runs each step in a SQLite transaction with no file copy (`run-store.ts:831-855`), and the store runs in WAL mode (`run-store.ts:307-309`).
  - Migration steps are invisible even though they do real work: v3 normalizes records, v5 backfills state hashes, v8 backfills opening states (`run-store.ts:831-848`; `migrations.ts:95`, `114-125`, `156-169`).
  - Row counts touched per step are never recorded, so the migration log's most useful column does not exist in the data.
  - The v5 watermark gate is an internal dedup mechanism for posting and event evidence (`migrations.ts:114-125`; `snapshot-storage.ts:110-140`) and is never named to the player; the prompt's "legacy row cannot bypass it" has no observable verdict.
  - No version is carried on the run manifest or the session view (`protocol.ts:156-165`, `572-600`), so neither the game header nor the Runs detail can show which format a save uses.
  - `get_balance_sheet` reports period status (`finance-tax.ts:439-470`), not store schema, so even the finance surface cannot answer "what version is this save?".
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
