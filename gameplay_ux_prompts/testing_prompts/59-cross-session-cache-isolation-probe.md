# Cross-session cache-isolation probe - gameplay UX prompt

> Adapted from `prompts/testing_prompts/59-cross-session-cache-isolation-probe.md`. Focus: the Guided Farm two-session drill where a student primes a cache in one farm and checks that the other farm never answers with it.

## Player fantasy

You are the farmer running two farms side by side on different seeds, switching between them. The fantasy is *each farm remembers only its own fields*: a zone mean computed in one grid never answers for the other's strips, a changed chunk invalidates its rollup, and two runs with the same seed still produce the same hash. A value that crosses between sessions is the loss.

## Goals

- **Grid-world isolation:** a zone mean computed in one grid world never answers for another world's strips.
- **Dirty invalidation:** a mutated chunk invalidates the corresponding rollup in the same session.
- **Registry memoization:** catalog and tool-schema memoization is immutable or keyed, never mutated per session.
- **Determinism preserved:** two runs with the same seed still produce identical state hashes despite caching.
- **No cross-seed leakage:** changing a seed changes exactly the seeded streams, not a stale cached value.
- **Learning goal:** the student can explain why "the number was already computed" is not a reason to reuse it in another farm.

## Where it appears

- **Guided Farm:** a **Two-session** drill on the Integrity desk. It shows Farm A and Farm B side by side with their seeds, a shared strip map, and a cache inspector listing each cached key, the session it belongs to and its state version. A "prime in A, read in B" control makes the leak attempt explicit.
- **Manual:** the open-session and cache-inspect tools with the session id and grid key as inputs.
- **AI cockpit:** the job view shows each session's calls, the cache keys touched and whether a value was reused across sessions.

## Core loop

1. **Notice** two farms with different seeds and the cache inspector's keys.
2. **Choose** to compute a zone mean in Farm A, then read the same zone in Farm B.
3. **Confirm** the read; the preview shows which session's cache would answer.
4. **Read** the result: Farm B's own value, or a cross-session hit flagged as a finding.
5. **Mutate** a chunk in A and check its rollup invalidates; then compare same-seed runs for identical hashes.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open two sessions | Two-session drill | seed A, seed B | Two independent farms |
| Prime a zone mean | Farm A map | zone | Cache entry for A only |
| Read the zone in B | Farm B map | same zone | B's own value or a leak |
| Mutate a chunk | Farm A map | chunk | A's rollup invalidated |
| Inspect the cache | Cache inspector | key | Owner session and state version |
| Compare same-seed runs | Hash panel | seed | Identical state hashes |
| Compare different seeds | Hash panel | seed A, seed B | Streams differ; no stale value |
| Pick the zone to prime | Farm A map | zone picker on the strip map, with coordinates as a hint | One zone selected in A |
| Choose a seed for a session | Two-session drill | seed field with a fresh-seed action and the current seed shown | Sessions keep their own seeded streams |

## Screens and panels

- **Session pair:** Farm A and Farm B cards with seed, tick and state hash, each visually distinct.
- **Strip map:** the shared grid with each strip labelled by its owning session.
- **Cache inspector:** key, value, owner session, state version and a "shared" warning if any.
- **Rollup status:** each cached zone mean with fresh or invalidated after a chunk edit.
- **Hash panel:** same-seed equality and different-seed divergence, written as words.
- **Empty state:** "No cache entries yet. Prime a zone to see who owns it."

## Feedback and consequences

- **Before commitment:** the read preview names the session and state version that would answer.
- **After commitment:** the value with its owner, or "cross-session hit" in amber.
- **Warnings:** a cache entry whose state version is older than its session is amber.
- **Never hide:** a shared mutable object, a stale rollup, or a hash difference between same-seed runs.
- **The deal before commitment, as a comparison:** the preview puts A's cached value beside B's expected own value, so a leak is visible as two numbers that should differ before the read.
- **Receipt in place:** each read keeps a receipt with the value, its owner, the state version, "cross-session hit" or "computed fresh", and a "Prime another zone" action; the hash panel verdict is part of the receipt.

## Progression and unlocks

- **New player:** two farms and one zone mean, with the owner label always visible.
- **Mid game:** the chunk mutation and the invalidation check unlock.
- **Later:** registry memoization and the same-seed hash comparison, where the student must decide whether a difference is a seed effect or a cache leak.

## Failure and recovery

- "This zone mean belongs to Farm A. Farm B must compute its own." -> session pair.
- "The chunk changed, so this rollup is stale and was discarded." -> rollup status.
- "This catalog entry was mutated for one session. Reopen it read-only." -> registry panel.
- "Two runs with the same seed produced different hashes. That is a finding." -> hash panel.
- "This value came from another seed's stream. Clear the cache and recompute." -> cache inspector.
- Every refusal keeps both sessions open with their values and the next valid action.

## Workers and automation

Workers in each session run against that session's state only. The crew panel shows the session a task belongs to, and automation cannot read another farm's cached rollup even when the zone looks identical.

## Accessibility and comfort

- The two sessions use distinct names and icons as well as color, and every cached value states its owner in text.
- Hash equality is written as "identical" or "different", not only shown as color.
- The strip map is keyboard navigable by zone, and the cache table has row headers.
- Reduced motion: values appear without a redraw animation; sound is opt-in.
- **Keyboard path:** session pair -> strip map zone -> Prime -> read in B -> cache inspector -> hash panel; Escape leaves the inspector and focus returns to the zone that was read.
- **Small screen and names:** at 360 px the two sessions stack with their names kept, the strip map does not force horizontal scroll, the owner label is part of each value's accessible name, and axe stays serious/critical clean with the cache inspector open.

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
- **Registry state is mutated by one farm** - prevention: registry entries are read-only or keyed per session; recovery: reopen the entry.
- **A missing cached value reads as zero** - prevention: an absent entry renders "not cached" and the read recomputes, never `0`; recovery: the cache inspector.
- **A hash comparison is read as proof of isolation** - prevention: the panel separates "same seed -> identical" from "different seed -> different streams" and names the first differing tick; recovery: the cache inspector shows what was reused.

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
