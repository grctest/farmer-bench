# Cross-session cache isolation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/59-cross-session-cache-isolation-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - run-scoped grid worlds, content-keyed RNG and canonical caches, per-session dispatcher maps and per-run grid snapshots give real isolation, and Manual can call `get_grid_status`, but there is no Two-session drill, cache inspector, owner label or same-seed hash panel, and Guided Farm holds one session at a time.

## What the prompt asks for

- **Grid-world isolation:** a zone mean computed in one grid world never answers for another world's strips.
- **Dirty invalidation:** a mutated chunk invalidates the corresponding rollup in the same session.
- **Registry memoization:** catalog and tool-schema memoization is immutable or keyed, never mutated per session.
- **Determinism preserved:** two runs with the same seed still produce identical state hashes despite caching.
- **No cross-seed leakage:** changing a seed changes exactly the seeded streams, not a stale cached value.
- **Learning goal:** the student can explain why "the number was already computed" is not a reason to reuse it in another farm.
- A **Two-session** drill on the Integrity desk shows Farm A and Farm B side by side with seeds, a shared strip map, and a cache inspector listing each key, its owning session and state version.
- A "prime in A, read in B" control makes the leak attempt explicit; the Manual tools take a session id and grid key; the AI cockpit shows each session's calls, cache keys touched and any cross-session reuse.
- A stale rollup, a shared mutable object or a same-seed hash difference is never hidden; every refusal keeps both sessions open with their values and the next valid action.

## Current UX support

Legend: yes = the mode has the surface and the evidence behind it; partial = the mode has some of it; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Two farms side by side with seed, tick, hash | no | no | no | The session list shows status, participant, day/phase, practice and resumable only (`session-list.tsx:39-61`); `SessionView` has a seed but no state hash (`protocol.ts:572-597`) |
| Zone mean owner label | no | partial | no | `get_grid_status` returns per-zone moisture and `cache.scope/version/bumps` (`tools/registry/grid.ts:48-131`); it is a generic form result, not a labelled owner table |
| Prime in A, read in B | no | no | no | Guided Farm keeps one session id in the URL and state (`GameScreen.tsx:460-467`); `SessionManager` can hold many (`sessions/manager.ts:1173-1182`) but no UI pairs them |
| Dirty chunk invalidates its rollup | no | partial | no | Rollup cache version/bumps are exposed (`tools/registry/grid.ts:121-125`); invalidation is real (`rollup-cache.ts:92-98`, `grid-tick.ts:1348-1356`) but no UI shows fresh vs stale per zone |
| Registry memoization immutable or keyed | partial | partial | partial | Catalog objects are detached from state (`catalog-reference.ts:95-116`, `:124-174`); RNG caches are keyed by seed and stream (`rng.ts:126`, `:146-170`, `:182-198`); canonical cache is a WeakMap with an optional verify (`canonical.ts:15-16`, `:120-131`) |
| Same-seed runs produce identical hashes | no | partial | no | Compare states only "Seed commitment matches" (`CompareScreen.tsx:122-134`); frame hashes exist in RunDetail (`RunDetail.tsx:332-341`) but are not compared |
| Different seeds change only the streams | no | partial | no | Compare's seed note is the only signal (`routes/runs.ts:743-751`); no per-stream or per-tick divergence |
| Cache inspector table | no | partial | no | `get_grid_status` returns cache stats and checksums (`tools/registry/grid.ts:48-131`); no table component renders them |
| Empty state | no | no | no | No copy for "no cache entries yet" |

## Gaps

- **Guided Farm is single-session.** `GameScreen` holds one `sessionId`, and the session list opens one at a time (`GameScreen.tsx:734-744`); the two-farm fantasy has no entry point.
- **The session list has no identity.** It shows participant, day/phase and badges (`session-list.tsx:39-61`) but not seed, state hash, catalog pin or autonomy detail, so two farms cannot be told apart.
- **No cache inspector.** `get_grid_status` already returns `cache.scope`, `version`, `bumps`, live and persisted checksums and per-zone means (`tools/registry/grid.ts:96-130`), but nothing renders it as a table with an owner column; the action catalog does not include the tool at all (`game/action-catalog.ts:36` starts the curated definitions; `get_grid_status` is absent).
- **No owner label on values.** `cachedZoneMean` keys include the cache scope, grid identity, geometry, strips and version (`rollup-cache.ts:138-158`), but the returned number carries no session tag to the UI.
- **No rollup status.** The cache exposes hits/misses/bumps (`rollup-cache.ts:100-117`), yet no screen marks a zone mean fresh or invalidated after a chunk edit.
- **No same-seed hash panel.** Compare shows a seed note, not state hashes (`CompareScreen.tsx:122-134`, `protocol.ts:338-345`); the frame diff carries `fromHash`/`toHash` on the wire (`protocol.ts:222-228`) but the diff card renders only ticks and section summaries (`RunDetail.tsx:446-481`).
- **No cross-session reuse report.** The AI job view shows argv, progress and logs (`AIScreen.tsx:717-749`), not cache keys touched per session.
- **Invalidation is global, not attributable.** `notifyZoneCommits` bumps every live cache (`rollup-cache.ts:223-227`), which is safe but hides which session's chunk caused the bump; the grid world itself is run-scoped (`grid-tick.ts:294-312`) while a module-global store remains the default for direct calls (`grid-tick.ts:314-322`).
- **Verification is opt-in by environment.** Canonical cache mutation checking only runs when `FARMBENCH_VERIFY_CACHE=1` (`canonical.ts:28-30`), and the RNG cache can only be disabled by `FARMBENCH_DISABLE_RNG_CACHE=1` (`rng.ts:176`); neither is a drill control.
- **No teaching.** Hints, tutorial objectives and glossary say nothing about sessions, caches or determinism (`game/hints.ts:1-53`, `game/tutorial.ts:68-82`).

## Proposed UX

- **Two-session drill** on the Integrity desk: two practice farms, A and B, created from different seeds in one flow ("Open a pair"). Practice only, each labelled "Practice, unranked".
- **Session pair cards:** A and B with distinct name, icon and colour, the seed when visible (otherwise "seed committed"), day, tick and state hash in monospace with a copy control. A and B are never distinguished by colour alone.
- **Strip map:** the shared grid with every strip labelled "A" or "B" by owner; selecting a zone highlights the owning session card.
- **Cache inspector table:** columns key, value, owner session, state version, freshness and a "shared" warning row. The empty state reads "No cache entries yet. Prime a zone to see who owns it."
- **Prime/read control:** "Prime this zone in A" then "Read the same zone in B", with a preview that names the session and state version that would answer; the result is B's own value or an amber "cross-session hit".
- **Rollup status:** after "Change a chunk in A", the cached mean greys to "stale" and recomputes; the version and bump reason are shown, with the cause named as A's chunk when the drill owns it.
- **Hash panel:** same seed -> "identical" with both hashes aligned; different seed -> "different streams, no stale value" with the first differing tick named; a same-seed difference is a held finding.
- **Primary flow:** open the pair -> prime in A -> try to read in B -> read B's own value -> mutate a chunk in A -> read the invalidation -> compare same-seed runs -> compare different seeds.

## Data and server needs

- Add `stateHash` and an optional `rollupCache` summary to `SessionView` (`protocol.ts:572-597`), populated from the session's grid world in `sessions/manager.ts:546-585`.
- Project `get_grid_status` output (`tools/registry/grid.ts:48-131`) into a bounded desk view: per-zone mean, owner scope, version, freshness and checksum.
- Expose per-session rollup stats from `sessionSpatialTelemetry` (`runner/session-commit.ts:49-59`) rather than the process-wide `liveRollupCacheStats` alone (`rollup-cache.ts:229-249`).
- Add a same-seed comparison route: two run refs -> per-day state hashes and the first differing tick; reuse the snapshot reader in `routes/runs.ts:227-269`.
- Keep seeds redacted when `seedVisible` is false (`sessions/observation.ts:65-76`); the drill uses practice sessions so a visible seed is a deliberate choice.
- Do not expose another session's farm state - only cache ownership metadata and hashes.

## Accessibility

- The two sessions use distinct names and icons as well as colour, and every cached value states its owner in text.
- Hash equality is written as "identical" or "different", not only shown as colour.
- The strip map is keyboard navigable by zone, and the cache table has row headers and a caption.
- Values are monospace with copy controls; the freshness state is icon + word.
- Reduced motion: values appear without a redraw animation; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows a seed determines a farm's random streams and that a grid is divided into zones.
- **Likely misconception:** "same zone shape means same soil". The correction is the owner label and the different-seed comparison.
- **First success:** priming a zone in A, reading it in B, and getting B's own value.
- **Teaching order:** session ownership -> dirty invalidation -> registry memoization -> same-seed determinism -> cross-seed divergence.
- **Safe practice:** two scratch sessions that can be discarded independently.

## Usability risks

- **A cross-session hit looks like a normal value** - prevention: every value names its owning session; recovery: the cache inspector shows the key.
- **A stale rollup survives a chunk edit** - prevention: the rollup status flips to invalidated and names the bump reason; recovery: recompute the zone.
- **Trust risk - same seed diverges and is blamed on randomness** - prevention: the hash panel compares same-seed runs explicitly; recovery: the first differing tick is named.
- **Registry state is mutated by one farm** - prevention: registry entries are read-only or keyed per session; recovery: reopen the entry.

## Emotional experience and pacing

- **Before:** curiosity about what the two farms share.
- **During:** careful switching and comparison.
- **After:** confidence when each farm answers for itself; concern at a shared value.
- **Peak and ending:** the peak is the cross-session read returning B's own number; the ending is same-seed hashes matching. Remove the suspicion that every cached number is contaminated.

## Juice and feedback moments

- **Cache entry owned** (level 1): the entry appears with its session tag and version; reduced motion: static tag; sound: none.
- **Rollup invalidated** (level 2): the cached mean greys out with "stale" and recomputes from the new chunk; reduced motion: instant recompute; sound: one quiet tick, opt-in.
- **Cross-session leak - a finding** (level 3): the value is held amber with both session names until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should a student ever run two sessions at once, or is the drill always sequential?
- How much of the cache key should be visible without teaching implementation detail?
- Is a same-seed hash comparison the clearest determinism proof?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A zone mean from one grid world never answers for another world's strips.
- [ ] A mutated chunk invalidates its rollup in the same session.
- [ ] Catalog and tool-schema memoization is immutable or keyed per session.
- [ ] Two runs with the same seed produce identical state hashes.
- [ ] Changing a seed changes only the seeded streams, with no stale cached value.

## Core dependencies (out of scope)

- Grid rollups and dirty-chunk invalidation are engine authority; the UI shows ownership and freshness.
- Canonical hashing is core authority; the UI compares values and never computes them.
- Registry and dispatcher caching are runner authority; the UI reports what was reused.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **Guided Farm is single-session.** `GameScreen` holds one `sessionId`, and the session list opens one at a time (`GameScreen.tsx:734-744`); the two-farm fantasy has no entry point.
  - **The session list has no identity.** It shows participant, day/phase and badges (`session-list.tsx:39-61`) but not seed, state hash, catalog pin or autonomy detail, so two farms cannot be told apart.
  - **No cache inspector.** `get_grid_status` already returns `cache.scope`, `version`, `bumps`, live and persisted checksums and per-zone means (`tools/registry/grid.ts:96-130`), but nothing renders it as a table with an owner column; the action catalog does not include the tool at all (`game/action-catalog.ts:36` starts the curated definitions; `get_grid_status` is absent).
  - **No owner label on values.** `cachedZoneMean` keys include the cache scope, grid identity, geometry, strips and version (`rollup-cache.ts:138-158`), but the returned number carries no session tag to the UI.
  - **No rollup status.** The cache exposes hits/misses/bumps (`rollup-cache.ts:100-117`), yet no screen marks a zone mean fresh or invalidated after a chunk edit.
  - **No same-seed hash panel.** Compare shows a seed note, not state hashes (`CompareScreen.tsx:122-134`, `protocol.ts:338-345`); the frame diff carries `fromHash`/`toHash` on the wire (`protocol.ts:222-228`) but the diff card renders only ticks and section summaries (`RunDetail.tsx:446-481`).
  - **No cross-session reuse report.** The AI job view shows argv, progress and logs (`AIScreen.tsx:717-749`), not cache keys touched per session.
  - **Invalidation is global, not attributable.** `notifyZoneCommits` bumps every live cache (`rollup-cache.ts:223-227`), which is safe but hides which session's chunk caused the bump; the grid world itself is run-scoped (`grid-tick.ts:294-312`) while a module-global store remains the default for direct calls (`grid-tick.ts:314-322`).
  - **Verification is opt-in by environment.** Canonical cache mutation checking only runs when `FARMBENCH_VERIFY_CACHE=1` (`canonical.ts:28-30`), and the RNG cache can only be disabled by `FARMBENCH_DISABLE_RNG_CACHE=1` (`rng.ts:176`); neither is a drill control.
  - **No teaching.** Hints, tutorial objectives and glossary say nothing about sessions, caches or determinism (`game/hints.ts:1-53`, `game/tutorial.ts:68-82`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
