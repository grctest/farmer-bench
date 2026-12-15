# Schema-version migration gate - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/11-schema-version-migration-gate-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the run store migrates forward from v1 to v10 in order and refuses any store newer than the supported schema on both read and write opens (`run-store.ts:838-889`), and the Runs page shows a schema badge with refusal copy (`RunDetail.tsx:796-821`), but the player never sees a version card before opening a farm, a migration log, a future-save read-only card, a per-commit gate verdict, a backup notice or a version report.

## What the prompt asks for

- The store's current schema version and the latest supported version, before opening a farm.
- A legacy store walks every migration in order before any row is read.
- A store newer than this build is refused or opened read-only, never accepted.
- The v5 watermark gate is crossed only after migration; a legacy row cannot bypass it.
- Every read and commit entry point shows a version-gate verdict.
- A migration log records each step, rows touched, duration and result.
- A version badge, migration step list, future-save card, gate rows for read and commit, backup notice and empty state.
- Open dialog preview: version path (4 -> 5), backup location, rows expected, before Continue is enabled.
- Failure recovery: a failed step leaves the original save unchanged; restore the backup; "unavailable" never reads as "current".
- Keyboard path, 360 px stacking, icon + word states, reduced motion, 44 px targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Version before opening a farm | no | no | no | "Continue a farm" lists status, day, practice, resumable only (`session-list.tsx:39-59`) |
| Legacy store migrates in order | partial | partial | no | `migrate` loops `MIGRATIONS` (`run-store.ts:838-873`); runs silently on resume (`manager.ts:1656`) |
| Future store refused or read-only | partial | partial | partial | `migrate` throws when newer (`run-store.ts:841-845`); read-only open also throws (`:876-889`) |
| Version gate per read and commit | no | no | no | Gate runs once at open; no per-call verdict in `RunStore` |
| Migration log with rows touched | no | no | no | No log is persisted; `migrate` only bumps `PRAGMA user_version` |
| Backup of the original save | no | no | no | No backup step in `migrate` or `writeSnapshotImpl` |
| Version table in a run view | no | no | partial | Badge `schema {n} / {latest}` in the Records tab (`RunDetail.tsx:797-815`) |
| Future-save card with read-only | no | no | no | `assertCurrentSchema` refuses both older and newer in read-only mode (`run-store.ts:876-889`) |
| Gate row with guarded range | no | no | no | `RunCommitRowView` has seq/tick/clock/state hash, no gate (`protocol.ts:727-733`) |
| Honest unavailable version | no | no | partial | View type has numbers only (`protocol.ts:753-756`); no unavailable state |
| Resume blocked on catalog mismatch | partial | partial | no | Refused with a message (`manager.ts:1678`), unrelated to schema |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The store has ten ordered migrations (`migrations.ts:14-199`, asserted contiguous at `:216-235`), yet `migrate` writes no record of which steps ran, how many rows each touched or how long each took (`run-store.ts:838-873`); the only trace is `PRAGMA user_version`.
- No backup is taken before migration. A failed step rolls back its own transaction, but there is no untouched original copy to restore, and the UI has nowhere to say where one is.
- A future save is not offered read-only inspection: `inspectRun` opens read-only (`run-manager.ts:175-193`), and `assertCurrentSchema` throws for any version that is not exactly the latest (`run-store.ts:876-889`). The Runs page therefore errors on both a legacy and a future store instead of showing a card.
- A legacy save is silently migrated on resume: `manager.ts:1656` opens the store writable, `migrate` runs, and the player is never shown the version path or asked to confirm.
- The `STORE_SCHEMA` error code exists in the envelope union and status map (`protocol.ts:23`, `errors.ts:17`) but is never thrown; schema failures surface as generic `INTERNAL` errors.
- The Guided Farm front door has no version card: `StartFarmScreen` renders "Continue a farm" from `SessionList` (`start-farm-screen.tsx:191`, `session-list.tsx:39-59`), and a paused farm says "This farm is paused. Open it from the sessions list to resume." - circular copy with no version or migration information (`GameScreen.tsx:792-793`).
- The session metadata reader treats any `schemaVersion` other than 1 as no metadata at all: `readSessionMeta` returns `undefined` (`manager.ts:388-406`), so a future save is silently ignored rather than refused.
- `SCHEMA_VERSION = 1` (`version.ts:8`) travels in every API envelope (`protocol.ts:35-53`) but is never displayed; it is also distinct from the store's migration version, and no surface explains the difference.
- The only version display is the Records tab badge after Verify, which already carries the right refusal sentence ("A save from a newer schema is refused rather than read with guessed fields", `RunDetail.tsx:815-821`), but it appears after the save has already been opened.
- The commit rows in the same tab show seq, tick, clock and hash (`RunDetail.tsx:839-875`, `runs.ts:722-732`) with no version verdict or row range guarded, so the prompt's "every read and commit shows the gate" has no surface.

## Proposed UX

- **Version card** in the Open Farm dialog (the "Continue a farm" list): each save row shows `Save version 4 · supported 10` and a status word - `current`, `will update`, `newer than this game`, `unavailable`. Open carries the version, not just the name.
- **Migration preview** after choosing a legacy save and before Continue: the path (`4 -> 10`), the step count, a backup line ("A copy is kept at …"), and the note "No rows are read before the last step." Continue is disabled with a visible reason until the version check returns.
- **Migration log** in the run report after open: one row per step - from, to, step name, rows touched, duration, `done` / `failed` - with the final version and the backup location. The log stays until dismissed.
- **Future-save card**: "This save is from version 12; this game supports 10. It can be inspected read-only." with a Read-only button and no Play button. If the store cannot be read, "unavailable" occupies the version slot.
- **Gate row** on each read and commit in the Records tab: `read` or `commit`, the version check verdict, and the row range it guarded; a commit after migration gets a small version stamp.
- **Failure card**: "Step 7 -> 8 failed. Your original save is unchanged." with Retry and Restore backup.
- **Primary flow:** pick a save -> see the version and status -> read the migration path and backup -> Continue -> watch the steps complete -> read the final version -> export the version report.
- **Empty state:** "No save yet. Your first save will record its version."

## Data and server needs

- Publish `storeVersion` and `supportedVersion` on the session/run list item, not only on `RunIntegrityView` (`protocol.ts:753-756`); the store already exposes `readSchemaVersion` and `expectedSchemaVersion` (`run-store.ts:821-828`).
- Record a migration log (version, rows touched, duration, result) during `migrate` (`run-store.ts:838-873`), or persist it beside the store and read it back.
- Take a backup before the first migration and return its path; the store owns this, the UI only displays it.
- Allow a read-only open of a store whose version is not the latest: either a `readOnlyInspection` option beside `assertCurrentSchema` (`run-store.ts:876-889`) or a route that reads `PRAGMA user_version` before opening and reports it without touching rows.
- Map schema failures to the existing `STORE_SCHEMA` code (`errors.ts:17`) so the client can render the future-save card instead of a generic error.
- Make `readSessionMeta` return a typed `future` / `legacy` result instead of `undefined` on a version mismatch (`manager.ts:388-406`).
- Commit gate verdicts need a per-call check or a recorded verdict on `RunCommitRowView` (`protocol.ts:727-733`); today the gate is open-time only.

## Accessibility

- Versions are plain text with the words "save version" and "supported version", never a bare number.
- The migration log is a keyboard list; Enter opens a step's row count and result.
- Current, legacy, future, failed and unavailable are icon + word, never colour alone.
- 360 px: the log stacks step name over row count with no horizontal scroll; Read-only and Continue are 44 px targets whose names include the save version.
- Reduced motion: steps check off without a progress animation; sound is opt-in.
- Plain words first: "updating your save" before "migration", "newer than this game" before "future schema".

## Player mental model and learnability

- **Prerequisites:** the student knows a save file has a format that can change between game versions.
- **Likely misconception:** "an old save just works" - the preview says it updates forward first, and the backup line says why.
- **First success:** opening an old save and watching each step complete before the farm appears.
- **Teaching order:** version badge -> legacy open -> migration log -> future save -> commit gate.
- **Safe practice:** open a copy; the original is backed up before any step, and the read-only card never writes.

## Usability risks

- **A future save opens and corrupts the season** - prevention: refusal or a read-only card with a clear label; recovery: restore the backup.
- **A row is read before migration** - prevention: the log shows read counts per step and Continue is blocked until the last step; recovery: file the finding with the row range.
- **Migration is silent** - prevention: the preview and the step log; recovery: the version report.
- **Trust risk: a version badge that does not reflect the store** - prevention: the value is read from the store and shown with its source; recovery: re-read and report the mismatch.
- **Continue is disabled with no visible reason** - prevention: the reason sits under the button ("waiting for the version check"); recovery: a retry action.
- **A missing version reads as current** - prevention: "unavailable" occupies the version slot, never a blank; recovery: re-read the store and show the last update time.

## Emotional experience and pacing

- **Before:** cautious - old saves are where data goes missing.
- **During:** patient as each step reports and the backup line reassures.
- **After:** confident when the log is complete and the farm opens.
- **Peak and ending:** the peak is the final step completing; the ending is a version report with no gaps.

## Juice and feedback moments

- **Migration completes** (level 2): steps check off in order, one at a time; reduced motion: the final list appears static; sound: one soft chime, opt-in.
- **Future save refused** (level 1): a calm card with the two versions; reduced motion: instant; sound: none.
- **Commit after migration** (level 1): a small version stamp on the commit row; reduced motion: same; sound: none.

## Open questions

- Should students see version numbers, or only "updating your save"?
- Should a future save ever be playable, or always read-only?
- How long are backups kept, and where does the player find them?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The store version and the latest supported version are visible before opening.
- [ ] A legacy store migrates forward before any row is read.
- [ ] A future store is refused or opened read-only, never silently accepted.
- [ ] Every read and commit shows a version-gate verdict.
- [ ] A failed migration leaves the original save unchanged and the backup is named.
- [ ] The Open dialog shows the save version, the supported version and the migration path before Continue.
- [ ] Continue is disabled with a visible reason until the version check returns.
- [ ] A future save offers read-only inspection and never a Play button.
- [ ] An unavailable version says "unavailable", never "current".
- [ ] A test would fail if a row were read before its migration step.

## Core dependencies (out of scope)

- Schema version reading, the migration table and the snapshot watermark gate are engine authority (`persistence/migrations.ts`, `persistence/run-store.ts`); the UI displays the version path and the gate verdict.
- The backup and restore of the original save belong to the store; the UI only says where it is.
- A read-only open for a non-latest store needs a store-level option, not a client workaround.
- If the store does not publish a version, the badge keeps an honest unavailable state.
