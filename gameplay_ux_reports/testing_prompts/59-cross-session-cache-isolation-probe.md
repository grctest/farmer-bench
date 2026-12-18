# Cross-session cache isolation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/59-cross-session-cache-isolation-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the isolation itself is real and now directly tested: every session allocates its own `GridWorld` with its own scoped roll-up cache (`src/farmbench/runner/dispatcher.ts:431`, `src/farmbench/engine/spatial/grid-tick.ts:340-355`), the key carries scope, grid identity, geometry, strips and version (`src/farmbench/engine/spatial/parallel/rollup-cache.ts:125-145`), a dirty bump clears entries (`rollup-cache.ts:79-85`), restore clears them (`src/farmbench/runner/session-snapshot.ts:147`), and `tests/unit/parallel-rollup-cache.test.ts:121-164` interleaves two sessions and asserts independent seeds, rasters, checksums and bumps. The dashboard exposes only five aggregate cache fields (`src/_elysia/app/src/protocol.ts:4241-4246`) in the Field desk grid drawer (`grid-telemetry.tsx:189-219`), the Guided Farm header badge (`farm-summary.tsx:320-327`) and the season recap (`season-recap.ts:665-685`). Missing: a two-session view, a per-key inspector with an owner, a prime/read control and a same-seed hash panel. Two new problems: the only owner label is a process-local ordinal that changes on resume (`manager.ts:587-598`), and a zone commit in one farm bumps every live farm's cache (`rollup-cache.ts:210-214`), while `get_grid_status` already reads last-tick stats from the process-global fallback (`tools/registry/grid.ts:96`).

## What the prompt asks for

- A zone mean computed in one grid world never answers for another world's strips.
- A mutated chunk invalidates the corresponding roll-up in the same session.
- Catalog and tool-schema memoization is immutable or keyed, never mutated per session.
- Two runs with the same seed still produce identical state hashes despite caching.
- Changing a seed changes exactly the seeded streams, not a stale cached value.
- A Two-session drill on the Integrity desk: Farm A and Farm B side by side with seeds, a shared strip map and a cache inspector.
- A "prime in A, read in B" control that makes the leak attempt explicit.
- A read preview naming the session and state version that would answer, and a receipt with the value, owner, version and "cross-session hit" or "computed fresh".
- A hash panel writing "identical" or "different" and naming the first differing tick.
- Learning goal: the student can explain why "the number was already computed" is not a reason to reuse it in another farm.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grid-world isolation | partial | partial | partial | Each session allocates its own world (`src/farmbench/runner/dispatcher.ts:431`) with its own cache (`grid-tick.ts:340-355`); the key carries scope, grid identity, geometry, strips and version (`rollup-cache.ts:125-145`); interleaved two-session test (`tests/unit/parallel-rollup-cache.test.ts:121-164`). The drawer shows this world's scope/version only (`grid-telemetry.tsx:189-219`); `get_grid_status` also exposes scope/version (`tools/registry/grid.ts:122-126`). |
| Dirty invalidation | partial | partial | no | `markRollupDirty` bumps, clears and records the reason (`rollup-cache.ts:79-85`); rollback restore clears entries (`session-snapshot.ts:147`); only the aggregate version/bumps/last reason is visible (`grid-telemetry.tsx:203-217`, `field-desk.tsx:973-979`); no per-roll-up fresh/invalidated status. |
| Keyed registry memoization | partial | no | no | Validation schemas are keyed `domain:closed` (`src/farmbench/tools/registry.ts:257-279`); the HUD shows the catalog pin (`farm-summary.tsx:306-319`); but `activeEquipmentView` is one mutable module global (`machinery-system.ts:136-143`, read at `:887`), and the Integrity desk says cache owner labels have no published slice (`integrity-desk.tsx:1990`). |
| Same-seed determinism | partial | partial | no | The compare route computes `sameSeed` (`src/_elysia/app/src/routes/runs.ts:950-954`) and Compare writes one sentence (`CompareScreen.tsx:126-135`); per-run state hashes exist in RunDetail (`RunDetail.tsx:277-300`, `:382`, `:850-855`, `:930-960`), but no panel puts two same-seed hashes side by side. Engine chain tests: `tests/unit/consequence-single-mode-determinism.test.ts:37-57`. |
| No cross-seed leakage | partial | no | no | Compare says "Different seeds; comparison is descriptive only" (`CompareScreen.tsx:131`); no stream list, no first differing tick. |
| Session pair side by side | no | no | no | One session per screen (`GameScreen.tsx:142`, `PlayScreen.tsx:465-474`, `session-list.tsx:40-62`); nearest are Compare for two finished runs (`CompareScreen.tsx:108-123`) and the practice branch (`sessions.ts:93-102`). |
| Cache inspector with owner per key | no | no | no | The boundary publishes five aggregates only (`protocol.ts:4241-4246`, `observation.ts:5168-5174`); the observer test puts one entry in its fixture and the projection drops it (`src/_elysia/app/tests/observation.test.ts:1070`). |
| Prime in A, read in B | no | no | no | No prime or cache-read action; the drawer opens read-only grid tools (`grid-telemetry.tsx:1068-1082`); preview invokes tools without the grid world (`manager.ts:826`). |
| Read preview / receipt with owner + verdict | no | no | no | Tool previews carry only a digest and state hash (`protocol.ts:4825-4837`); `get_grid_status` returns scope/version/bumps but not hits/misses (`tools/registry/grid.ts:122-126`), so a read cannot say "computed fresh". |
| Hash panel with words + first differing tick | no | no | no | CompareView carries only NAV/cash series and seed/ruleset flags (`protocol.ts:748-755`); the store already has per-commit hashes (`protocol.ts:800-807`, `RunDetail.tsx:930-960`) but nothing joins two runs. |
| Seed shown per session | partial | partial | no | The start form has seed and blind seed (`start-farm-screen.tsx:128-146`); the open session header shows the seed only when the preference is on (`PlayScreen.tsx:491-495`); session list rows show no seed (`session-list.tsx:40-62`). |
| Teaching about seeds, sessions, caches | no | no | no | The glossary's seed entries are agronomic (`glossary.ts:684-690`); hints speak of planting seed (`hints.ts:6-7`); no cache or RNG-stream entry. |

Legend: yes = the mode has a player-facing surface supporting it end to end; partial = data or a fragment is visible but the task is incomplete; no = nothing player-facing exists in that mode.

## Gaps

- **No two-session view.** The play screens hold one `sessionId` (`GameScreen.tsx:142`, `PlayScreen.tsx:465-474`); the API can list and fetch every session independently (`sessions.ts:48-70`), so the missing part is UI, not data.
- **No cache inspector.** The boundary publishes scope, version, entry count, bumps and one last reason (`protocol.ts:4241-4246`, `observation.ts:5168-5174`); `RollupCache.entries` already holds `{value, version}` per key (`rollup-cache.ts:17-20`) but is never projected.
- **The only owner label is a process-local ordinal that changes on resume.** `createRollupCache` assigns `world-N` (`rollup-cache.ts:44-54`); resume builds a new GridWorld and restores snapshots into it (`manager.ts:568-598`), so the same farm is renamed after a reload. The HUD badge shows it with no farm name (`farm-summary.tsx:320-327`).
- **A zone commit in one farm invalidates every live farm's cache.** `notifyZoneCommits` loops over every WeakRef cache (`rollup-cache.ts:210-214`) and runs from the scheduler (`scheduler/index.ts:1182`); B's `lastBumpReason` would read `zone-commits:N` as its own last invalidation and `cacheEntries` drops to 0. The registry is never pruned (`rollup-cache.ts:36-39`, `:60-67`).
- **A player-facing cross-session read already exists in `get_grid_status`.** `liveGridSummary` calls `lastGridTickStats()` with no world (`tools/registry/grid.ts:96`), which falls back to the process-global `lastStats` (`grid-tick.ts:329-333`, written at `:1859`), so the LOD warning, dirty chunks, zone quality and tick checksum can come from whichever session ticked last.
- **No per-roll-up freshness.** Entries carry a version but a bump clears them (`rollup-cache.ts:79-85`), so nothing can show a stale rollup beside its recomputed value; only one global `lastBumpReason` survives.
- **No prime/read and no verdict.** The grid tool computes cached zone means (`tools/registry/grid.ts:69-80`) but reports no hits/misses (`:122-126`), and the preview path does not pass the grid world (`manager.ts:826`).
- **No same-seed hash panel or first differing tick.** Compare is NAV/cash by day (`protocol.ts:740-755`); the per-commit hash rows exist per run (`RunDetail.tsx:930-960`) but are never joined.
- **The Integrity desk has no isolation probe.** Its six families are dry-run, replay, alias, phase-lock, batch and gate (`integrity-plan.ts:347-378`); the desk honestly says cache owner labels are unpublished (`integrity-desk.tsx:1990`).
- **Shared mutable catalog view and an unbounded promise cache.** `activeEquipmentView` (`machinery-system.ts:136-143`) is written when any session's machinery system is constructed and read as a fallback (`:887`), so two sessions with different catalogs can read each other's equipment; `lensSeedProfitability` caches promises, including rejections, forever (`scenario-library.ts:853-864`).

## Proposed UX

- **Two-session drill** on the Integrity desk as a seventh probe family ("Isolation"): Farm A and Farm B cards side by side, each with name + icon, seed (respecting blind), day/phase, last turn state hash, world scope and cache version; at 360 px they stack.
- **Shared strip map** per field, reusing the Zone strips table (`grid-telemetry.tsx:873-918`) with an A/B owner column; keyboard navigable zone by zone; no horizontal scroll at 360.
- **Cache inspector** with one row per key: redacted label (field · zone · layer), value with unit, owner A/B, state version, fresh/stale; an absent key reads "not cached"; the header keeps scope/version/bumps.
- **Prime/read controls:** "Prime this zone in A" then "Read it in B"; the preview puts A's cached value beside B's expected own value; the receipt keeps value, owner, version, the verdict "computed fresh" or "cross-session hit", and a "Prime another zone" action.
- **Roll-up status** per zone after a chunk edit: fresh → invalidated → recomputed, old value beside new.
- **Hash panel:** "Same seed → identical" and "Different seed → different streams" as words, the first differing tick named on divergence, reusing `HashLine` (`lens-library.tsx:55-72`) for the two hashes.
- **Seed control per session:** current seed, a seed field and a fresh-seed action; a blind seed stays hidden.
- **Safe practice:** branch a practice session (`sessions.ts:93-102`) for the B side so the drill never mutates the scored farm.

## Data and server needs

- Publish a bounded, redacted per-key slice on `SpatialView` (`protocol.ts:4241-4246`): key label, value, owner, version. `RollupCache.entries` already holds `{value, version}` (`rollup-cache.ts:29`) and the observer test already builds an entry to project (`observation.test.ts:1070`).
- Name the owner: `SessionView` already carries `sessionId`, `participant` and `seed` (`protocol.ts:1072-1086`); put the same on the spatial slice or join it client-side.
- Do not publish the process-wide scope list as is: `sessionSpatialTelemetry` returns every live cache (`session-commit.ts:42-52` via `liveRollupCacheStats`, `rollup-cache.ts:217-236`) with no session id. Scope it to the player's sessions and redact the rest.
- Give the world a stable name: persist the scope or derive it from `runRef`/seed instead of `world-${counter}` (`rollup-cache.ts:44-54`), which changes on every resume (`manager.ts:587-598`).
- Attribute invalidations: `notifyZoneCommits` bumps caches with no owner (`rollup-cache.ts:210-214`); record which session or zone commit caused a bump so B can say "invalidated by Farm A".
- Pass the grid world and roll-up cache into preview (`manager.ts:826`) and surface `hits`/`misses` (`rollup-cache.ts:24-25`) so a read can honestly say "computed fresh" or "hit".
- Extend the compare view (`protocol.ts:748-755`) with each side's seed and the per-commit hashes already stored (`protocol.ts:800-807`; route `runs.ts:736-802`), then name the first differing tick; `loadCompareSide` already reads snapshot states (`runs.ts:311-357`).
- Fix the world-less stats read (`tools/registry/grid.ts:96`) and the shared equipment view (`machinery-system.ts:136-143`), or disclose them; keep unavailable rows as "not reported" rather than omitting them (`grid-telemetry.tsx:209-217`).

## Accessibility

- A/B use names and icons as well as colour; every cached value's owner is in its accessible name, not a tooltip.
- Hash equality is written "identical"/"different", not colour only.
- The cache table has row headers; the current zone strips table has only column headers (`grid-telemetry.tsx:873-918`).
- Keyboard path: session pair → strip map zone → Prime → read in B → inspector → hash panel; Escape leaves the inspector and returns focus to the zone read.
- At 360 px the pair stacks and the tables do not force horizontal scroll; the grid drawer currently relies on `overflow-auto` (`grid-telemetry.tsx:377`).
- Reduced motion: values appear without a redraw animation; the invalidation tick sound is opt-in. axe stays serious/critical clean with the inspector open.

## Player mental model and learnability

- **Prerequisites:** a seed determines a farm's random streams; a grid is divided into zones and strips.
- **Likely misconception:** "the zone looks the same, so the soil number is the same" - and its cousin "world-3 is Farm A". The correction is the owner label, the different-seed comparison, and a stable A/B name rather than the scope ordinal.
- **First success:** prime a zone in A, read it in B, and get B's own value.
- **Teaching order:** session ownership → dirty invalidation → registry memoization → same-seed determinism → cross-seed divergence.
- **Safe practice:** two practice branches that can be discarded independently (`sessions.ts:93-102`), never the scored session.

## Usability risks

- **A cross-session hit looks like a normal value** - prevention: every value names its owning session; recovery: the inspector shows the key.
- **A stale roll-up survives a chunk edit** - prevention: the status flips to invalidated; recovery: recompute the zone.
- **Trust risk - same seed diverges and is blamed on randomness** - prevention: an explicit same-seed comparison; recovery: the first differing tick is named.
- **A missing cached value reads as zero** - prevention: "not cached" and a recompute, never 0; today the identity rows omit the field instead of saying "not cached" (`grid-telemetry.tsx:209-217`).
- **A hash comparison is read as proof of isolation** - prevention: separate "same seed → identical" from "different seed → different streams"; recovery: the inspector shows what was reused.
- **A cross-session bump is read as sharing** - prevention: name the session that caused an invalidation; recovery: the per-key table shows no foreign entries.
- **"Replayed from cache" is read as cross-session** - prevention: the dedupe replay label (`outcome-banner.tsx:356-357`, `journal-panel.tsx:354-355`) says it is this session's call id, not another farm's value.

## Emotional experience and pacing

- **Before:** curiosity about what the two farms share.
- **During:** careful switching and comparison, with both farms' names always visible.
- **After:** confidence when each farm answers for itself; concern at a shared value.
- **Peak and ending:** the peak is the cross-session read returning B's own number; the ending is same-seed hashes matching. Remove the suspicion that every cached number is contaminated - and the new suspicion that B's cache moving means A wrote into it.

## Juice and feedback moments

- **Cache entry owned** (level 1): the entry appears with its session tag and version; reduced motion: static tag; sound: none.
- **Roll-up invalidated** (level 2): the cached mean greys out with "stale" and recomputes from the new chunk; reduced motion: instant recompute; sound: one quiet tick, opt-in.
- **Cross-session leak - a finding** (level 3): the value is held amber with both session names until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should a student ever run two sessions at once, or is the drill always sequential?
- How much of the cache key should be visible without teaching implementation detail?
- Is a same-seed hash comparison the clearest determinism proof, or does a per-stream seed list teach more?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A zone mean from one grid world never answers for another world's strips.
- [ ] A mutated chunk invalidates its rollup in the same session.
- [ ] Catalog and tool-schema memoization is immutable or keyed per session.
- [ ] Two runs with the same seed produce identical state hashes.
- [ ] Changing a seed changes only the seeded streams, with no stale cached value.
- [ ] Every cached value names its owning session and state version in text, and an absent entry reads "not cached", never zero.
- [ ] The read receipt stays with the value, owner, verdict ("computed fresh" or "cross-session hit") and a next action.
- [ ] A cross-session hit is held amber with both sessions named until acknowledged; it is never styled as a normal value.
- [ ] The hash panel writes "identical"/"different" and names the first differing tick on divergence.
- [ ] At 360 px the session pair stacks without horizontal overflow, and a test asserts a zone mean from A never answers in B.
- [ ] If a zone commit in A bumps B's cache, the inspector names A as the cause; it never presents the bump as B's own dirty chunk.
- [ ] The owner label survives a resume: reopening a farm does not rename it.

## Core dependencies (out of scope)

- Grid roll-ups and dirty-chunk invalidation are engine authority; the UI shows ownership and freshness.
- Canonical hashing is core authority; the UI compares values and never computes them.
- Registry and dispatcher caching are runner authority; the UI reports what was reused.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
