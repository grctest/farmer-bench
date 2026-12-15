# Schema-version migration gate farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/11-schema-version-migration-gate-farmer.md`. Focus: the Guided Farm / evidence-view experience of unsupported save versions being rejected and forward-only migrations running before any read or commit.

## Player fantasy

You are the operator opening an old save. You want the farm to walk forward through every migration step before you see a single row - and you want a save from the future to stop at the door rather than quietly corrupt your season. No silent upgrade, no silent downgrade.

## Goals

- **Show the version:** the store's current schema version and the latest supported version before opening.
- **Walk forward:** a legacy store runs its migrations in order before any snapshot is read.
- **Refuse the future:** a store newer than the latest supported version is rejected or opened read-only, never accepted.
- **Cross the gate in order:** the v5 watermark gate is crossed only after migration; a legacy row cannot bypass it.
- **Check every door:** every read and commit entry point consults the version gate.
- **Leave a record:** the migration log shows each step, rows touched and the result.

## Where it appears

- **Guided Farm / evidence view:** the Open Farm dialog's version card, the Integrity desk's Schema Gate card, and the migration log in the run report.
- **Manual:** the read-only version table and the migration step list - brief.
- **AI cockpit:** the job view's store-open and commit rows with the version verdict - brief.

## Core loop

1. **Notice** the version badge: "Save version 4 - supported 5".
2. **Choose** Open.
3. **Confirm** after the preview: "This save will be migrated 4 -> 5. A backup will be kept."
4. **See** the migration log: each step, rows touched, final version - or "This save is newer than this game - open read-only".
5. **Plan** next: commit a phase, or export the version report.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open a farm | Main menu > Open | Save | Version check, then migration or refusal |
| Inspect version | Version badge | - | Current and latest supported versions |
| Migrate | Open dialog > Continue | - | Forward steps run in order; a backup is kept |
| Open a future save | Open dialog > Read-only | Save | Refused for play, readable for inspection |
| Commit a phase | Save Stream > Commit | Phase | Gate verdict before the commit |
| Export version report | Schema Gate > Export | Season | Version path and rows read after each step |
| Inspect a step | Migration log > step | Step (list) | From, to, rows touched, duration and result |

## Screens and panels

- **Version badge:** current version, latest supported, and a status of current, legacy or future.
- **Migration log:** from, to, step name, rows touched, and a result of done or failed.
- **Future save card:** the save's version, the supported version, and a read-only button.
- **Gate row:** read or commit, with the version check verdict and the row range it guarded.
- **Backup notice:** where the untouched original is kept.
- **Empty state:** "No save yet. Your first save will record its version."

## Feedback and consequences

- **Before commitment:** "Opening this save will migrate it. A backup is kept."
- **After commitment:** "Migrated 4 -> 5. 1,204 rows read after migration."
- **Warnings:** "A row was read before migration." is a red finding, not a note.
- **Never hide:** a skipped step, a future version accepted, or a failed step that still opened the farm.
- **Deal before commitment:** the Open dialog lists the version path (4 -> 5), the backup location and the rows expected, before Continue is enabled.
- **Receipt:** the migration log stays on screen after open: each step, rows touched, final version and where the backup is, until dismissed.

## Progression and unlocks

- **New player:** the version badge on the first save.
- **Mid game:** the migration log after the first legacy open.
- **Later:** the future-save card and the commit gate, after one full season.

## Failure and recovery

- "This save is from version 7; this game supports 5. It opened read-only." -> update, or continue read-only.
- "Migration step 4 -> 5 failed. Your original save is unchanged." -> retry or restore the backup.
- "The store version is unavailable." -> shown as "unavailable", never "current".
- The original save is never overwritten on failure.

## Workers and automation

None directly. Migration runs automatically on open, but every step is listed and the player confirms before it starts.

## Accessibility and comfort

- Version numbers are plain text with the words "save version" and "supported version".
- The migration log is a keyboard list; each step can be opened for its row count.
- Current, legacy, future and failed are icon + word, never colour alone.
- Reduced motion: steps check off without a progress animation; sound is opt-in.
- Plain words - "updating your save" - before "migration".
- Keyboard path: the version badge opens the gate card, Tab reaches Read-only and Continue, Escape closes the dialog and returns focus to the save row.
- 360 px: the migration log stacks step name over row count with no horizontal scroll; Read-only and Continue are 44 px targets whose names include the save version.

## Player mental model and learnability

- **Prerequisites:** the student knows a save file has a format that can change between game versions.
- **Likely misconception:** an old save just works. The preview says it migrates forward first.
- **First success:** opening an old save and watching each migration step complete.
- **Teaching order:** version badge -> legacy open -> migration log -> future save -> commit gate.
- **Safe practice:** open a copy; the original is backed up before any step.

## Usability risks

- **A future save opens and corrupts** - prevention: refusal or read-only with a clear label; recovery: restore the backup.
- **A row is read before migration** - prevention: the log shows read counts per step; recovery: file the finding.
- **Migration is silent** - prevention: the preview and the step log; recovery: the version report.
- **Trust risk:** a version badge that does not reflect the store - prevention: the value is read from the store and shown with its source; recovery: report the mismatch.
- **Continue is disabled with no visible reason** - prevention: the reason sits under the button ("waiting for the version check"); recovery: a retry action.
- **A missing version reads as current** - prevention: "unavailable" occupies the version slot, never a blank; recovery: re-read from the store and show the last update time.

## Emotional experience and pacing

- **Before:** cautious - old saves are where data goes missing.
- **During:** patient as each step reports.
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

- Schema version reading, the migration table and the snapshot watermark gate are engine authority; the UI displays the version path and the gate verdict.
- The backup and restore of the original save belong to the store; the UI only says where it is.
- If the store does not publish a version, the badge keeps an honest unavailable state.
