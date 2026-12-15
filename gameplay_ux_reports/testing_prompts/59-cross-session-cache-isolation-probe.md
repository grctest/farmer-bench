# Cross-session cache isolation - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/59-cross-session-cache-isolation-probe.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - each session already owns its own grid world and uniquely scoped roll-up cache, dirty writes bump and clear that cache, the zone key carries world scope, grid identity, geometry and strips, and the grid drawer shows the scope, version, entry count, bumps and last invalidation reason; but there is no two-session drill, no cache inspector listing keys with an owner, no side-by-side session pair and no same-seed hash comparison.

## What the prompt asks for

- A zone mean computed in one grid world never answers for another world's strips.
- A mutated chunk invalidates the corresponding rollup in the same session.
- Catalog and tool-schema memoization is immutable or keyed, never mutated per session.
- Two runs with the same seed still produce identical state hashes despite caching.
- Changing a seed changes exactly the seeded streams, not a stale cached value.
- A two-session drill showing Farm A and Farm B with seeds, a shared strip map and a cache inspector.
- A "prime in A, read in B" control that makes the leak attempt explicit.
- A read preview naming the session and state version that would answer.
- A receipt with the value, owner, state version and "cross-session hit" or "computed fresh".
- A hash panel writing "identical" or "different" and naming the first differing tick.
- Learning goal: the student can explain why "the number was already computed" is not a reason to reuse it in another farm.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grid-world isolation | yes | yes | yes | Each session creates its own `GridWorld` (`dispatcher.ts:431`); the roll-up memo is "scoped to this run; never share across concurrent runs" (`grid-tick.ts:361-374`) |
| Dirty invalidation | yes | yes | yes | `markRollupDirty` bumps the version, clears entries and records the reason (`rollup-cache.ts:86-105`); the commit stats expose bumps (`session-commit.ts:51-56`) |
| Keyed registry memoization | partial | partial | partial | Tool validation schemas are cached per `domain:closed` (`registry.ts:260-276`), which is immutable content; the catalog bundle is loaded once per server, not per session, with no player-facing provenance |
| Same-seed determinism | partial | partial | partial | `CompareView.sameSeed` says whether two runs share a seed (`routes/runs.ts:916-923`); each run's manifest shows a state hash (`RunDetail.tsx:277-304`), but no panel compares two same-seed hashes |
| No cross-seed leakage | partial | partial | partial | The cache key includes the world scope and grid identity (`rollup-cache.ts:137-171`); `sameRuleset` is compared (`CompareScreen.tsx:134-150`) but the seed comparison is only a sentence |
| Session pair side by side | no | no | no | The game opens one session at a time (`GameScreen.tsx`); `SessionList` opens one farm (`session-list.tsx:44-66`) |
| Cache inspector with owner per key | no | no | no | Only counts are published: scope, version, entries, bumps, last reason (`protocol.ts:3762-3775`; `observation.ts:4267-4274`); the Integrity desk explicitly says "Cache owner labels ... have no published slice" (`integrity-desk.tsx:1948-1950`) |
| Prime in A, read in B control | no | no | no | No drill surface; the strip map is a read-only drawer (`grid-telemetry.tsx:849-947`) |
| Read preview / receipt | no | no | no | No cache read action exists in the UI |
| Hash panel with words and first differing tick | no | no | no | Compare writes seed/ruleset sentences (`CompareScreen.tsx:126-150`) but no identical/different hash verdict or first differing tick |

Legend: yes = the dashboard supports it end to end; partial = data or a fragment is visible but the player-facing task is incomplete; no = nothing in the dashboard supports it.

## Gaps

- **No two-session drill.** The dashboard runs one farm per view; there is no Farm A/Farm B pair with seeds, ticks and state hashes.
- **No cache inspector.** The grid drawer shows aggregate counts (`grid-telemetry.tsx:189-218`) but not one row per cached key with its owner session and state version.
- **No ownership label on values.** A zone mean rendered on the Field desk does not say which session's cache produced it.
- **No leak attempt.** There is no explicit "prime in A, read in B" control, so the isolation guarantee is invisible until something breaks.
- **No invalidation view per zone.** `lastBumpReason` is one line for the whole cache (`grid-telemetry.tsx:214-216`); a per-rollup fresh/invalidated status does not exist.
- **No same-seed hash panel.** Two runs can be compared by day and NAV (`CompareScreen.tsx:107-203`) but their state hashes are never compared as "identical" or "different".
- **No teaching.** Hints, tutorial and glossary do not explain seeds, sessions or caches (`hints.ts`, `tutorial.ts`, `glossary.ts`).

## Proposed UX

- **Two-session drill** on the Integrity desk: a Farm A and Farm B card side by side, each with seed, tick, state hash and a distinct name + icon; at 360 px they stack with names kept.
- **Strip map** shared between the cards, with every strip labelled by its owning session, keyboard navigable zone by zone.
- **Cache inspector table:** key, value, owner session, state version and a "shared" warning if any; an absent key reads "not cached", never `0`.
- **Prime/read controls:** "Prime this zone in A" then "Read it in B"; the preview puts A's cached value beside B's expected own value so a leak would be two numbers that should differ before the read.
- **Read receipt:** the value, its owner, the state version, "computed fresh" or "cross-session hit" in amber, and a "Prime another zone" action.
- **Rollup status:** each cached zone mean marked fresh or invalidated after a chunk edit, with the recomputed value beside the old one.
- **Hash panel:** "Same seed -> identical" and "Different seed -> different streams" as words, with the first differing tick named on divergence.
- **Primary flow:** open two sessions -> see the owner labels -> prime a zone in A -> read it in B -> see B's own value -> mutate a chunk in A -> see the rollup invalidated -> compare same-seed runs -> read "identical".

## Data and server needs

- Publish the cache entries (key, value, owner, version) or a bounded redacted slice in `SpatialView` (`protocol.ts:3762-3775`); `RollupCache.entries` already holds `{value, version}` (`rollup-cache.ts:36-42`).
- Add the session id or a display owner name to the spatial projection so a value can name its session (`observation.ts:4120-4274`).
- Expose per-rollup freshness (fresh/invalidated) and the chunk that invalidated it, or the last bump reason per key.
- Add state hashes and seeds to `CompareRunHeader` (`protocol.ts:694-720`) and a `sameSeedHashes` verdict with the first differing tick; `CompareSeriesPoint` already has per-day values.
- Make the session list multi-open or add a drill mode that holds two session ids at once.
- Any value the engine does not publish keeps an honest unavailable state.

## Accessibility

- The two sessions use distinct names and icons as well as colour; every cached value states its owner in text.
- Hash equality is written as "identical" or "different", not only shown as colour.
- The strip map is keyboard navigable by zone and the cache table has row headers.
- Owner labels are part of each value's accessible name, not a tooltip.
- Escape leaves the inspector and focus returns to the zone that was read.
- Reduced motion: values appear without a redraw animation; sound is opt-in.
- At 360 px the session pair stacks, the strip map does not force horizontal scroll, and axe stays serious/critical clean with the cache inspector open.

## Player mental model and learnability

- **Prerequisites:** the student knows a seed determines a farm's random streams and that a grid is divided into zones.
- **Likely misconception:** "same zone shape means same soil". The correction is the owner label and the different-seed comparison.
- **First success:** priming a zone in A, reading it in B, and getting B's own value.
- **Teaching order:** session ownership -> dirty invalidation -> registry memoization -> same-seed determinism -> cross-seed divergence.
- **Safe practice:** two scratch sessions that can be discarded independently.

## Usability risks

- **A cross-session hit looks like a normal value** - prevention: every value names its owning session; recovery: the cache inspector shows the key.
- **A stale rollup survives a chunk edit** - prevention: the rollup status flips to invalidated; recovery: recompute the zone.
- **Trust risk - same seed diverges and is blamed on randomness** - prevention: the hash panel compares same-seed runs explicitly; recovery: the first differing tick is named.
- **A missing cached value reads as zero** - prevention: an absent entry renders "not cached" and the read recomputes; recovery: the cache inspector.
- **A hash comparison is read as proof of isolation** - prevention: the panel separates "same seed -> identical" from "different seed -> different streams"; recovery: the inspector shows what was reused.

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
- [ ] Every cached value names its owning session and state version in text, and an absent entry reads "not cached", never zero.
- [ ] The read receipt stays with the value, owner, verdict ("computed fresh" or "cross-session hit") and a next action.
- [ ] A cross-session hit is held amber with both sessions named until acknowledged; it is never styled as a normal value.
- [ ] The hash panel writes "identical"/"different" and names the first differing tick on divergence.
- [ ] At 360 px the session pair stacks without horizontal overflow, and a test asserts a zone mean from A never answers in B.

## Core dependencies (out of scope)

- Grid rollups and dirty-chunk invalidation are engine authority; the UI shows ownership and freshness.
- Canonical hashing is core authority; the UI compares values and never computes them.
- Registry and dispatcher caching are runner authority; the UI reports what was reused.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
