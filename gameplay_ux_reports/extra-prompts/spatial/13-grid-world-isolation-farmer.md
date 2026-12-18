# Grid-world-isolation farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/13-grid-world-isolation-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported. The only current facts are diagnostic: `worldIdentityRows` says "Grid world id — Not published — GridWorld carries no id" and shows the roll-up cache scope, version, entries, bumps and last invalidation (`src/_astro/src/components/game/grid-telemetry.tsx:180-219`), while each field has a checksum in the grid table (`grid-telemetry.tsx:447-451`). Sessions are listed by status, participant, day/phase and practice/scored, with no world id or checksum (`src/_astro/src/components/common/session-list.tsx:14-68`), and the Compare view compares runs, not live worlds (`src/_astro/src/islands/CompareScreen.tsx:136-149`). There is no session chip with a checksum, no "open a second season" dialog, no side-by-side world columns, no changed/unchanged marker and no isolation evidence row. The player cannot see two worlds, so they cannot see that they do not bleed.

## What the prompt asks for

- A session chip and open-seasons list showing which world and rollup cache a season owns.
- Each run getting its own world from a factory, not a module-global store.
- Rasters keyed by seed and field so equal seeds in different worlds cannot collide.
- Mutating one world's moisture leaving the other byte-identical.
- Warming a rollup cache in one world not serving another's read.
- A tick or zone commit bumping only the owning world's cache version and clearing its entries.
- Dropping one world leaving the other ticking with no stale or shared state.
- A season evidence card with pass/fail/unavailable for isolation.
- A prefilled whole-number seed and a field picker in the open-season form.
- Two Compare columns with changed cells marked only in the edited season.
- An isolation receipt naming both checksums, with a shared-cache warning.
- A confirmation on close that names the checkpoints kept, and 360 px/axe support for the session menu.

## Current UX support

Legend: yes = the surface carries the requirement today; partial = a published value or generic surface exists but the core interaction is missing; no = no player-facing affordance.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| World identity / cache scope | partial | partial | no | `src/_astro/src/components/game/grid-telemetry.tsx:180-219` prints "Grid world id — Not published", cache scope, version, entries, bumps and last invalidation |
| Per-field checksum | partial | partial | no | `grid-telemetry.tsx:447-451` short checksum; source `src/_elysia/app/src/protocol.ts:4137` |
| Cache invalidation is reported | partial | no | no | `grid-telemetry.tsx:209-217` shows bumps and last reason; recap at `src/_astro/src/game/season-recap.ts:674-685` |
| Session chip with name/seed/checksum | no | no | no | Farm summary shows ruleset and NAV (`src/_astro/src/components/game/farm-summary.tsx:224-277`), no world checksum |
| Open seasons list | partial | no | no | `src/_astro/src/components/common/session-list.tsx:14-68` lists sessions by status/participant/day/phase, no seed or checksum |
| Open a second season / field picker | no | no | no | Start screen posts seed and mode only (`src/_astro/src/components/game/start-farm-screen.tsx:42-49`); no field picker in a second-world dialog |
| Compare two live worlds | no | no | no | `src/_astro/src/islands/CompareScreen.tsx:136-149` compares runs' NAV, autonomy and rulesets, not grid worlds |
| Changed/unchanged markers | no | no | no | No world-level diff UI in the frontend |
| Isolation receipt | no | no | no | No "Season A changed; Season B unchanged" surface exists |
| Shared-cache warning | no | no | no | Nothing flags a shared entry; the cache is a single row of statistics (`grid-telemetry.tsx:203-217`) |
| Close with checkpoint-naming confirm | no | no | no | No close-world control; session list only opens sessions (`session-list.tsx:42-60`) |
| Evidence row for isolation | no | no | no | `src/_astro/src/game/season-recap.ts:623-792` has Grid world, cache and checksums but no isolation row |
| Seed whole-number validation | partial | no | no | Start screen stores a trimmed seed string (`start-farm-screen.tsx:42`, `134`); no range shown |
| AI job view of world/cache version | no | no | no | AI components render job list and logs (`src/_astro/src/components/ai/job-list.tsx`); no spatial field |

## Gaps

- **No world identity to show.** `grid-telemetry.tsx:189-196` explicitly says GridWorld carries no id, so the session chip's "short world id" cannot be populated; the dashboard can only show the cache scope.
- **No per-session checksum display.** Checksums are per field (`grid-telemetry.tsx:447-451`), not per world, and the session list has no checksum column (`session-list.tsx:40-60`).
- **No second-world flow.** `start-farm-screen.tsx:42-49` posts mode and seed; there is no "open another season with the same seed" dialog and no field picker for it. `entity-choices.ts:39-110` offers fields but is not wired to a world-opening form.
- **Compare is the wrong object.** `CompareScreen.tsx:136-149` compares completed runs and warns about mixed rulesets; it does not show two live worlds or a changed-cell marker.
- **Cache isolation is statistics, not evidence.** The grid drawer shows one cache version and bump reason (`grid-telemetry.tsx:203-217`); there is no per-world version comparison and no shared-entry alarm.
- **No isolation evidence row.** `season-recap.ts:623-792` has Grid world and cache rows but no world-ownership, key-isolation, raster, cache, dirty-signal or disposal row.
- **No close/confirm model.** There is no way to dispose one world while another keeps ticking, and no confirmation naming kept checkpoints.
- **No safe seed validation display.** The seed is a text input with no visible allowed range (`start-farm-screen.tsx:134`), so "same seed, still independent" cannot be shown before opening.

## Proposed UX

- **Session chip:** add a chip in the season header showing season name, seed and short checksum prefix (or "checksum not published"), with a details disclosure for the cache scope and version. World ids stay out of player copy unless the engine publishes one; use the season name as the identity.
- **Open seasons:** reuse `SessionList` (`src/_astro/src/components/common/session-list.tsx:14-68`) to add a "Open a second season" action with a prefilled whole-number seed (allowed range beside the field) and a field picker from `entity-choices.ts:39-110`. Before creating, show both checksum prefixes and the sentence "Opening a second season with the same seed creates an independent world."
- **Open receipt in place:** keep "Season B opened — cache scope … — cache v1 — checksum …" in the dialog with "Open B" and "Close"; never collapse to a toast. Reuse `src/_astro/src/components/game/action-dialog.tsx:1061-1129`.
- **Compare panel add two world columns:** show season name, seed, cache version and checksum prefix per column, with changed cells marked only in the edited season. Reuse the Compare surface (`src/_astro/src/islands/CompareScreen.tsx`) rather than add a desk.
- **Isolation receipt:** "Season A changed; Season B unchanged" with both checksums; a shared-cache entry or a checksum change in both seasons renders an amber finding banner, never a green match.
- **Close confirmation:** name the checkpoints kept, require explicit confirm, and state that the other season keeps ticking. Offer "reopen from checkpoint" as recovery.
- **Evidence card:** add world ownership, key isolation, raster, cache, dirty signalling and disposal rows to Spatial evidence (`src/_astro/src/components/game/season-recap.tsx:186-194`) with real pass/fail/unavailable states (`season-recap.ts:11-23`).
- **Compare row semantics:** each row carries a changed marker that appears only on the side that changed; an unchanged row shows a neutral dash on the other side, never an empty cell that could be read as "no data". The receipt beneath reads "Season A changed; Season B unchanged" with both checksum prefixes, and any shared-cache entry turns that line into an amber finding banner.
- **Before-the-click proof:** the open dialog shows both seasons' checksum prefixes and cache versions before the second world is created, with the sentence "Same seed, still independent". If the engine refuses a second world, the button is disabled and the reason is printed under it rather than inferred from a grey control.
- **Close flow:** the confirmation names the checkpoints kept and states that the other season keeps ticking; the closed column folds into a "Closed — checkpoints kept" line rather than vanishing, so the player can still see what was disposed. Reopening from a checkpoint restores the column with a "from checkpoint" label.
- **Read-only honesty:** the Compare view states "read-only — re-reading both seasons changes nothing"; refresh re-reads both columns together so a checksum cannot appear to change because only one side was polled.
- **AI cockpit:** job detail shows world id (or "not published"), cache version and any bump, read-only and level 0-1.

## Data and server needs

- Publish a per-session world identity and a world-level checksum, or state honestly that GridWorld has no id (`grid-telemetry.tsx:189-196`). Today only per-field checksums exist (`protocol.ts:4137`).
- Publish a "second world" creation operation with seed and field, and a per-world cache version/entries snapshot at open time.
- Publish a world comparison (changed cells, both checksums, cache versions) so Compare can show isolation rather than run summaries.
- Publish a shared-cache detector flag or state that it is not available; the current cache statistics cannot prove independence.
- Publish a close/dispose operation that names kept checkpoints.
- Publish seed bounds for whole-number validation in the open form.
- No personal data is involved; ids and full checksums live in a details disclosure with copy.

## Accessibility

- Sessions are distinguished by name, colour and a short checksum, never colour alone; the existing session list uses badges and words (`session-list.tsx:47-59`).
- Checksums are copyable and shown in grouped characters, following `shortHash` usage (`grid-telemetry.tsx:450`).
- Keyboard moves through season columns and rows; Escape closes the session menu and returns focus to the chip.
- Reduced motion removes the column swap animation, consistent with `src/_astro/src/styles/global.css:216-235`.
- "World" is explained as "this season's map data" on first use, linked from the chip.
- At 360 px the compare columns stack one season under the other with the changed marker on each row; no horizontal scroll at a checksum.
- Axe-clean with the session menu open; the chip's accessible name matches the visible season name and checksum prefix.

## Player mental model and learnability

- **Prerequisites:** the student knows two saves can exist at once.
- **Likely misconception:** "The same seed means one shared farm." The two-world Compare view shows equal starting conditions but separate state; the copy says "same seed, still independent".
- **First success:** editing one season and seeing the other's checksum unchanged.
- **Teaching order:** session chip, open a second season, compare, edit one, close one.
- **Safe practice:** comparing is read-only and closing keeps checkpoints, so nothing is lost by trying.

## Usability risks

- **The player edits the wrong season** - prevention: active season highlighted in the header and Compare; recovery: undo or restore a checkpoint.
- **A shared cache leaks between worlds** - prevention: per-world cache version and a shared-entry alarm; recovery: restart the season from a checkpoint.
- **Trust risk: two seasons show the same checksum after one was edited** - prevention: both columns refresh together; recovery: file a finding with both values.
- **Disposal loses a season** - prevention: confirmation names the checkpoints kept; recovery: reopen from a checkpoint.
- **A disabled Open button with no reason** - prevention: when the seed matches an open season, explain "same seed — the new season is independent" rather than disabling; if the engine blocks it, write the reason under the button; recovery: pick another field or close a season.
- **The compare table overflows on a phone** - prevention: two columns collapse to stacked cards with the changed marker on each row; recovery: checksum wraps and stays copyable.

## Emotional experience and pacing

- **Before:** curiosity about comparing seasons and a little fear of cross-contamination.
- **During:** careful attention to which season is active; this is an instrument surface, not a delight surface.
- **After:** trust that the seasons do not bleed.
- **Peak and ending:** the compare showing one changed and one untouched is the peak; the ending is a clean close. Remove the fear of losing progress.

## Juice and feedback moments

- **Second season opens** (level 1): a new column slides in; reduced motion: instant; sound: none.
- **Compare refreshes** (level 1): only the changed column ticks; reduced motion: static; sound: none.
- **Isolation confirmed** (level 2): a "separate" stamp appears between columns; reduced motion: static; sound: a soft click, opt-in.
- **Season closed** (level 2): the column folds with a checkpoint note; reduced motion: instant; sound: a low tone, opt-in.

## Open questions

- Do students need multiple concurrent seasons at all, or is this an evidence-side concern?
- Should Compare be the primary surface for isolation, or should a session chip carry the proof?
- How should a shared-cache leak be surfaced without alarming a student who has done nothing wrong?
- Can the engine publish a world id and a world-level checksum, or must the UI keep saying "not published"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each open season has its own world and cache, shown in the header, or says not published.
- [ ] Editing one season never changes another season's checksum.
- [ ] Equal seeds in two seasons do not collide.
- [ ] Closing one season leaves the other running.
- [ ] A shared cache or cross-season checksum change is visible and reportable.
- [ ] The Compare view states what is read-only.
- [ ] The session chip and compare columns lead with season names; world ids appear only in the detail disclosure.
- [ ] The seed field is prefilled, whole-number validated, and the other season's field is a picker rather than free text.
- [ ] Opening a second season ends with an in-place receipt naming both checksums and the new world/cache.
- [ ] At 360 px the compare view has no horizontal overflow, and axe reports no serious or critical violations with the session menu open.
- [ ] A test names the behaviour: edit season A and assert season B's checksum is byte-identical.

## Core dependencies (out of scope)

- World creation and disposal, raster keys and the rollup cache are engine-owned; the UI only displays published identity and statistics.
- The cache key and versioning are engine-owned; the UI never recomputes a checksum or a cache version.
- If a session's world is gone, the UI shows unavailable and offers its checkpoint rather than simulating a world.
