# Grid-world isolation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/spatial/13-grid-world-isolation-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine already isolates worlds: each session gets its own `GridWorld` with a scoped roll-up cache and identity-keyed memo (`dispatcher.ts:431-434`, `rollup-cache.ts:36-70`, `:124-158`), and a two-session isolation test exists (`tests/unit/parallel-rollup-cache.test.ts:121`), but the dashboard has no season chip, no open-seasons list, no two-season checksum compare and no isolation evidence - only a Run-details badge that names the cache scope as "world" (`farm-summary.tsx:322-329`) and world rows in the Field desk grid card (`grid-telemetry.tsx:188-218`).

## What the prompt asks for

- **Know the session:** the player can see which world and roll-up cache the current season owns.
- **Create per run:** each run gets its own world from a factory, not a module-global store.
- **Key by identity:** rasters key by seed and field so equal seeds in different worlds cannot collide.
- **Prove raster independence:** mutating season A's moisture leaves B's raster and checksum byte-identical.
- **Prove cache independence:** warming a zone mean in A does not serve B's read from A's entry.
- **Signal dirtiness locally:** a tick or zone commit bumps only the owning world's cache version and clears its entries.
- **Dispose safely:** dropping one world leaves the other ticking without stale or shared state.
- **Leave evidence:** a season report with pass, fail or unavailable for isolation.
- Surfaces: the season header's session chip, Records > Open seasons, the two-season Compare view, the field card's map checksum and the Season report's Isolation evidence card.
- Manual gets a per-session grid status read; the AI cockpit's job view shows the world id, cache version and any bump.
- Compare shows two columns with checksums and change markers, a Refresh both, and an isolation receipt ("Season A changed; Season B unchanged", both checksums).
- A shared-cache warning appears as an amber line and is never hidden; the open dialog previews both checksum prefixes before the second world is created.
- Closing warns that the world is disposed while checkpoints stay; an unavailable world reopens from a checkpoint; a failed close keeps the season open.
- Accessibility: seasons by name, colour and short id; copyable grouped checksums; keyboard column/row navigation; reduced motion removes the column swap; "world" explained on first use.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Session/world identity chip | no | no | no | Only a Run-details badge: `world <scope> · cache vN` (`farm-summary.tsx:322-329`); `worldIdentityRows` adds run ref, cache scope, entries, bumps and last invalidation to the Field desk grid card (`grid-telemetry.tsx:188-218`); `SessionView` has no world id (`protocol.ts:1001-1035`) |
| Open a second season from Records | no | no | no | Sessions are listed only before a farm opens (`start-farm-screen.tsx:191`, `session-list.tsx:13-66`); Office tabs are fixed (`office-dialog.tsx:64-230`) and Records is an id search dialog (`records-dialog.tsx:31-114`) |
| Two seasons at once | partial | partial | partial | The server keeps up to four sessions (`serve.ts:120`, `manager.ts:1325-1332`) and each is its own run store (`history-desk.tsx:576-580`), but the client shows one farm at a time with no switcher |
| Compare two seasons' checksums | no | no | no | Compare aligns NAV and cash by day, labels same-seed and same-ruleset (`CompareScreen.tsx:122-151`) and shows per-side provider/ruleset/catalog (`:210-256`); no checksum, world or cache column |
| Field map checksum | partial | partial | partial | Grid table prints per-field checksum and last close (`grid-telemetry.tsx:441-455`); the Layers footnote prints the live checksum and what it covers (`:1041-1047`); `get_grid_status` returns `liveChecksum` per field (`registry/grid.ts:97-130`) |
| Cache independence visible | partial | partial | no | Scope, version, entries, bumps and last reason are in the grid drawer (`grid-telemetry.tsx:198-217`) and a Field desk footnote (`field-desk.tsx:972-978`); hits and misses are not projected (`protocol.ts:3765-3795`) |
| Dirty signalling stays local | partial | partial | no | A raster-changing tick bumps the owning world's cache (`grid-tick.ts:1802-1809`), but a zone commit invalidates every live cache (`rollup-cache.ts:223-227`); the UI shows a version, never a bump event |
| Dispose a season safely | no | no | no | No close or dispose control exists in `src/_astro/src`; branching is practice-only (`history-desk.tsx:502-506`); checkpoints are run-store watermarks (`session-snapshot.ts:93-98`) |
| Isolation receipt / shared-cache warning | no | no | no | `liveRollupCacheStats()` (`rollup-cache.ts:229-249`) has no consumer and no receipt component reads two scopes |
| Isolation evidence card | no | no | no | Season recap has informational world, cache and checksum rows (`season-recap.ts:629-660`) but no pass/fail isolation rows |
| Per-session grid status read | partial | yes | no | `get_grid_status` is a registered observe tool (`registry/grid.ts:134-257`) opened through the action catalog; the AI cockpit has no grid view (`AIScreen.tsx:422`, `:895`) |
| Crew belong to a season | partial | partial | no | One active farm makes ownership implicit; work orders carry field ids (`field-desk.tsx:1426-1436`) and no surface labels which season a crew order belongs to |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

## Gaps

- **No world id exists to show.** `GridWorld` is a store, a roll-up cache and last stats (`grid-tick.ts:368-385`); the cache scope string `world-N` is the only stable name, and the UI says so honestly (`grid-telemetry.tsx:184-187`, `observation.ts:4117-4122`, `protocol.ts:3761-3764`).
- **The header chip is buried and wrongly named.** The badge sits inside the collapsed "Run details" disclosure (`farm-summary.tsx:271-329`) and prints the cache scope after the word "world"; the season name, seed (when visible) and checksum prefix are absent.
- **No open-seasons surface.** `SessionList` appears only on the start screen (`start-farm-screen.tsx:191`); the Office has no seasons tab (`office-dialog.tsx:64-230`) and the Runs page lists persisted runs, not live sessions (`RunsScreen.tsx:75-230`).
- **Compare cannot prove isolation.** It has no checksum, cache version or world column, and its same-seed line is a single sentence rather than two state fingerprints (`CompareScreen.tsx:122-140`).
- **No dirty-signal event is visible.** Version, bumps and last reason are current values (`grid-telemetry.tsx:198-217`); nothing shows "this tick bumped v12 to v13" and nothing attributes a bump to a season.
- **Cross-world invalidation contradicts the prompt's "owning world only".** `notifyZoneCommits` bumps every live cache (`rollup-cache.ts:223-227`), including a second season's; it cannot serve stale data, but the signal is not isolated and would look like cross-talk if shown.
- **Isolation telemetry is not projected.** `sessionSpatialTelemetry` returns the world checksum and per-scope cache stats (`session-commit.ts:49-59`) but no route exposes them; `SpatialView` carries only the current session's values (`observation.ts:4267-4303`).
- **No close/dispose or checkpoint-reopen path.** The snapshot drawer is evidence-only and branching is a practice action (`history-desk.tsx:442-509`, `:502-506`); nothing in the client closes a world.
- **No shared-cache warning can fire.** No component reads `liveRollupCacheStats()` (`rollup-cache.ts:229-249`), so a scope collision would be silent.
- **The season report is informational, not evidential.** The Grid world row prints "not reported" as its value with the cache scope in the detail (`season-recap.ts:629-638`), and no row is pass, fail or unavailable.

## Proposed UX

- **Session chip in the farm header:** a small barn SVG, the season name, a short world id (`w-3f2a`) and a monospace checksum prefix (`4c1e…`) beside the day stamp; the seed appears only when seed visibility allows. Clicking opens the Session sheet.
- **Session sheet (dialog):** world id and cache scope labelled separately, cache version, bumps, last invalidation reason, live checksum with Copy, per-field checksum prefixes and last Night close. Escape and a Close button return focus to the chip.
- **Records > Open seasons:** a new Office tab listing each open season as a row - name, seed (masked when hidden), short world id, checksum prefix, cache version, last tick and status - with "Open another season" as the primary button and "Compare checksums" as secondary. Empty state: "One season open. Open another to compare them."
- **Open-second-season dialog:** seed prefilled from the current season (masked if hidden), field as a picker over known fields, and one sentence: "Same seed, separate world: an edit in one never changes the other's map or checksum." The two existing checksum prefixes are shown above the confirm.
- **Isolation strip in Compare:** two aligned columns (A and B) above the NAV chart with checksum, cache version, last tick and world id; a read-only badge, "Refresh both", and a changed marker only in the edited column. No combined rank.
- **Isolation receipt in the journal:** after a mutating action, one line - "Season A changed; Season B unchanged. A 4c1e…, B 9a02…" - with both checksums selectable and copyable.
- **Shared-cache warning:** an amber line with an icon and words - "Two seasons share a cache entry; do not mutate until reviewed" - plus a Report action that pins a finding through the existing finding ledger (`integrity-plan.ts:621-761`).
- **Close a season:** a confirm that names the checkpoints kept - "Close Season A? Its world is disposed; checkpoints remain." A failed close keeps the season open with the error.
- **Isolation evidence card in the season report:** rows for world ownership, key isolation, raster independence, cache independence, dirty signalling and disposal, each pass, fail or unavailable with one evidence line and a copyable value.
- **Primary flow:** header chip -> Session sheet -> Open seasons -> open a same-seed season -> Compare strip -> edit one field -> journal receipt -> close one season -> the other keeps ticking.

## Data and server needs

- A stable `worldId` on `GridWorld` (`grid-tick.ts:368-385`) projected with the cache scope; until the engine provides one the UI must keep saying "cache scope", never invent an id (`grid-telemetry.tsx:184-187`).
- `SpatialView` already carries `worldScope`, `cacheVersion`, `cacheEntries`, `cacheBumps`, `lastBumpReason`, `liveChecksum` and per-field `checksum` (`protocol.ts:3765-3795`, `observation.ts:4267-4303`); add cache `hits`/`misses` and a per-field last-bump day.
- A session-level projection for the Open seasons list: world id or scope, live checksum prefix, cache version, last tick and status, either on `SessionView` (`protocol.ts:1001-1035`) or a new `SessionSeasonView` beside it.
- Extend `CompareView` with per-side `worldScope`, `liveChecksum`, `cacheVersion` and field checksum prefixes; the compare route already receives both run refs (`runs.ts:881-899`).
- A close/dispose session route that returns the retained checkpoint ids; the run store already tracks checkpoint watermarks (`session-snapshot.ts:93-98`).
- A route serving `sessionSpatialTelemetry` for every live scope (`session-commit.ts:49-59`, `rollup-cache.ts:229-249`) so the shared-cache warning has real data.
- Checksums and world scopes are not secrets and may ride the redacted payload; seed display stays behind `seedVisible` (`protocol.ts:1013-1015`).

## Accessibility

- Seasons are distinguished by name, a colour token and a short id, never colour alone; the Compare columns carry text labels "A" and "B" in each cell header.
- Checksums are copyable, grouped in fours, wrapped visually but copied whole; a Copy button has an accessible name naming the value.
- Keyboard: arrow keys move between Compare columns and rows; the Session sheet traps focus and Escape returns it to the chip; the Open seasons list is a real list of buttons.
- Reduced motion removes the new-column swap; the isolation stamp stays static; sound is opt-in and never carries meaning.
- At 360 px the Compare columns stack one season under the other with the changed marker kept on each row; no horizontal scroll at a checksum.
- Axe: the Session sheet is a labelled dialog with Escape and focus return; the chip's accessible name matches its visible season name and checksum prefix.

## Player mental model and learnability

- **Prerequisites:** the student knows two saves can exist at once and that a seed is a starting condition, not an identity.
- **Likely misconception:** "The same seed means one shared farm." The Compare strip shows two worlds with equal starting conditions but separate checksums.
- **First success:** editing one season and watching only its checksum change.
- **Teaching order:** session chip -> open a second season -> compare -> edit one -> close one.
- **Safe practice:** comparing is read-only, and closing a season keeps its checkpoints.

## Usability risks

- **The player edits the wrong season** - prevention: the active season is named and highlighted in the header and Compare; recovery: undo or restore a checkpoint.
- **A shared cache leaks between worlds** - prevention: per-session cache versions shown together and a collision raises the amber warning; recovery: restart the season from a checkpoint.
- **Trust risk: two seasons show the same checksum after one was edited** - prevention: both columns refresh together and carry a timestamp; recovery: file a finding with both values.
- **Disposal loses a season** - prevention: the confirmation names the checkpoints kept; recovery: reopen from a checkpoint.
- **A disabled Open button with no reason** - prevention: a matching seed explains "same seed - the new season is independent"; an engine block writes its reason under the button; recovery: pick another field or close a season.
- **The compare table overflows on a phone** - prevention: stacked cards at 360 px; recovery: the checksum wraps and stays copyable.

## Emotional experience and pacing

- **Before:** curiosity - what would the same seed do differently?
- **During:** careful attention to which season is active, with a quiet screen at the moment of editing.
- **After:** trust that the seasons cannot bleed into each other.
- **Peak and ending:** the Compare showing one changed and one untouched column is the peak; the ending is a clean close with a checkpoint note. Remove the fear of cross-contamination.

## Juice and feedback moments

- **Second season opens** (level 1): a new column settles in over 120 ms; reduced motion: instant; sound: none.
- **Compare refreshes** (level 1): only the changed column ticks; reduced motion: static values; sound: none.
- **Isolation confirmed** (level 2): a "separate" stamp appears between the columns once the checksums differ as expected; reduced motion: static stamp; sound: a soft click, opt-in.
- **Season closed** (level 2): the column folds into a checkpoint note; reduced motion: instant; sound: one low tone, opt-in.

## Open questions

- Do students need multiple concurrent seasons at all, or is this an operator-only power feature?
- Should the Compare view be the primary isolation surface, or the Session sheet?
- How should a shared-cache leak be surfaced without alarming a player who cannot act on it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each open season has its own world and cache, shown in the header without collapsing the two into one "world" label.
- [ ] Editing one season never changes another season's checksum.
- [ ] Equal seeds in two seasons do not collide.
- [ ] Closing one season leaves the other running, and the checkpoints kept are named.
- [ ] A shared cache entry or a cross-season checksum change is visible and reportable.
- [ ] The Compare view states what is read-only.
- [ ] The session chip and compare columns lead with season names; world ids appear only in the detail disclosure.
- [ ] The seed field is prefilled, whole-number validated, and the field is a picker rather than free text.
- [ ] Opening a second season ends with an in-place receipt naming both checksums and the new world.
- [ ] At 360 px the compare view has no horizontal overflow, and axe reports no serious or critical violations with the session menu open.
- [ ] A test names the behaviour: edit season A and assert season B's checksum is byte-identical.

## Core dependencies (out of scope)

- World creation and disposal, raster keys and the roll-up cache are engine-owned (`grid-tick.ts:368-385`, `rollup-cache.ts:36-70`).
- The cache key and versioning are engine-owned; the UI only displays their statistics.
- A stable world id and per-world zone-commit invalidation are engine changes; the UI must not derive an id from array order or a scope string it was told is not an id.
- If a session's world is gone, the UI shows unavailable and offers its checkpoint; reopening is a run-store capability.
