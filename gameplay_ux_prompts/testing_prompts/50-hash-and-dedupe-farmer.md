# Hash-and-dedupe farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/50-hash-and-dedupe-farmer.md`. Focus: the Guided Farm archive drill where a student mutates a saved state in place, re-commits it, and checks that the hash moves and the timeline does not duplicate.

## Player fantasy

You are the archivist-farmer who suspects the save file is telling a small lie. You change one persisted value without committing, read the hash, then commit the same logical state a second time through a normal phase end. The fantasy is *the record is the farm*: the hash notices your change, the duplicate commit is deduplicated, and a replay of the archive reproduces exactly the same numbers.

## Goals

- **Recompute on mutation:** `stateHash` and the cached canonical hash reflect an in-place change instead of returning a stale cached value.
- **Snapshot identity:** a `(run_id, tick, state_hash)` row is unique - re-committing identical state adds no second row.
- **Chain validity:** archives and manifests still verify after a deduplicated commit.
- **Cache invalidation:** an observation cache is invalidated when the underlying state changes.
- **Replay determinism:** replaying the deduplicated run reproduces identical hashes at every recorded tick.
- **Learning goal:** the student can explain why "same state" and "same row" are different questions.

## Where it appears

- **Guided Farm:** the **Archive desk** drill. It shows the current state hash, a cached hash, the snapshot timeline as a list of `(tick, hash)` rows, and a "mutate without commit" control that edits one persisted field in a scratch copy. The Integrity desk shows the manifest chain as a vertical seal list, and the Replay view shows the same run replayed tick by tick.
- **Manual:** the save and commit tools with the raw hash displayed, plus a "read cached hash" action.
- **AI cockpit:** the job view shows the mutation, the commit, the hash before and after, and whether a derived row was written or deduplicated.

## Core loop

1. **Notice** the state hash, the cached hash and the snapshot timeline.
2. **Choose** a persisted field to change in place without committing.
3. **Confirm** the mutation and read both hashes; a cached hash that does not move is the first warning.
4. **Commit** the same logical state twice through normal phase ends.
5. **Check** the timeline for one row, the chain seals for validity, and the replay for identical hashes; a duplicate row or stale hash is pinned as a finding.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Mutate without commit | Archive desk | field, value | Scratch state changes; hash should change |
| Read the state hash | Archive desk | - | Recomputed hash |
| Read the cached hash | Archive desk | - | Cached value, flagged if stale |
| Commit the state | Phase end | - | One snapshot row for the tick |
| Re-commit identical state | Phase end | - | Deduplicated; no second row |
| Verify the manifest chain | Integrity desk | - | Each seal valid or the first broken one |
| Replay the run | Replay view | tick range | Per-tick hashes to compare |
| Choose the field to mutate | Archive desk | field picker of persisted fields, each with its current value and type | Only that field changes in the scratch copy |
| Set the replay range | Replay view | start tick and end tick, bounded to the recorded ticks and defaulted to the full run | Per-tick hashes ready to compare |

## Screens and panels

- **Hash pair:** recomputed and cached hash side by side with a match or stale badge.
- **Snapshot timeline:** rows of tick, hash and source, with duplicates highlighted rather than merged.
- **Chain seals:** each manifest entry with its hash, parent and a verify state.
- **Cache inspector:** the observation cache key, the state version it was built from, and whether it was invalidated.
- **Replay strip:** recorded hash versus replayed hash per tick, with the first divergence named.
- **Empty state:** "No snapshots yet. End a phase to commit the first one."

## Feedback and consequences

- **Before commitment:** the commit preview shows the tick, the hash that will be written and whether a row with that key already exists.
- **After commitment:** "committed once" or "deduplicated - identical state already recorded at tick N".
- **Warnings:** a cached hash that matches the old state after a mutation is amber with "cache not invalidated".
- **Never hide:** a duplicate row, a broken chain link, or a replay divergence - each keeps its tick and hash.
- **The deal before commitment, as one sentence:** "This commit will write one row at tick T with hash H, or nothing if that row already exists - it never edits an earlier row", shown beside the button so the dedupe outcome is predictable rather than a surprise.
- **Receipt in place:** a commit or a dedupe leaves a receipt card with its seal ("committed" or "already recorded"), the tick, the written hash or the original row's tick, the chain verdict and a "Do another" that returns to the same scratch field; the timeline stays behind it.

## Progression and unlocks

- **New player:** one commit, one hash and a simple timeline.
- **Mid game:** the in-place mutation control and the cached hash are unlocked.
- **Later:** double commit, chain verification and replay comparison, where the student must decide which of a stale hash, a duplicate row or a cache miss actually happened.

## Failure and recovery

- "The cached hash did not change after your edit. The cache was not invalidated." -> cache inspector.
- "A snapshot already exists for this run, tick and hash. The commit was deduplicated." -> timeline row.
- "The manifest chain is broken at tick N: the parent hash does not match." -> seal detail.
- "Replay produced a different hash at tick N. The recorded state is not reproducible." -> replay strip.
- "The observation cache is from an older state version and cannot answer for this one." -> rebuild cache.
- Every refusal keeps the timeline and hashes visible with the next valid action.

## Workers and automation

An automation that commits at phase end uses the same dedupe key as a player. The job view shows which of its commits were written and which were deduplicated, so a student can see automation did not inflate the timeline.

## Accessibility and comfort

- Hashes are shown in a monospaced, grouped form with a copy control, and differences are highlighted character by character as text.
- Match, stale and duplicate are icon + word + color, never color alone.
- The timeline is a real table with row headers, reachable by keyboard, and the replay strip exposes "same" or "different" as words.
- Reduced motion: rows appear without sliding; sound is opt-in.
- **Keyboard path:** Archive desk -> field picker -> mutate -> read both hashes -> Commit -> receipt -> the timeline row; Escape leaves the drill with the scratch copy intact and focus returns to the field that was mutated, not to the page top.
- **Small screen and names:** at 360 px the hash pair stacks above the timeline and a long hash wraps inside its monospaced block instead of widening the page; copy and verify controls stay 44 px, the "stale" and "deduplicated" badges are announced by the same words they show, and axe stays serious/critical clean with the commit preview and a finding row open.

## Player mental model and learnability

- **Prerequisites:** the student knows a phase end writes a snapshot and that a hash is a fingerprint of state.
- **Likely misconception:** "if the game did not warn me, nothing changed". The drill shows a silent stale cache and a silent duplicate are both findable.
- **First success:** mutating a field, seeing the recomputed hash move while the cached one does not, and fixing the cache.
- **Teaching order:** hash recompute -> snapshot identity -> dedupe -> cache invalidation -> chain validity -> replay determinism.
- **Safe practice:** a scratch run where the mutation is discarded; the real archive is never edited.

## Usability risks

- **A stale cached hash is trusted** - prevention: cached and recomputed hashes are always shown together; recovery: rebuild the cache.
- **A duplicate row hides in a long timeline** - prevention: duplicates are labelled and sorted to the top; recovery: open the row's source.
- **Trust risk - the chain verifies while a row is duplicated** - prevention: chain verification and dedupe are reported separately; recovery: the timeline shows both facts.
- **A replay divergence is blamed on the student** - prevention: the first divergent tick and both hashes are shown; recovery: compare against the recorded artifact.
- **An absent cached hash is read as zero or as "matches"** - prevention: an empty cache renders "not cached", never `0` or a blank that looks equal; recovery: the cache inspector offers a rebuild.
- **A deduplicated commit is read as a failed commit** - prevention: the receipt says "already recorded at tick N" and links that row; recovery: the retry returns to the same preview with the original row in view.

## Emotional experience and pacing

- **Before:** mild suspicion - saves usually lie a little.
- **During:** careful attention as the two hashes and the timeline disagree.
- **After:** trust when they reconcile; a clean finding when they do not.
- **Peak and ending:** the peak is the duplicate commit returning "already recorded"; the ending is a replay that matches tick for tick. Remove the fear of losing the archive - everything is on a scratch copy.

## Juice and feedback moments

- **Hash moves** (level 1): the recomputed hash updates with a short highlight of the changed characters; reduced motion: final string only; sound: none.
- **Commit deduplicated** (level 2): the row settles with a "same state" stamp and no new line; reduced motion: static stamp; sound: one quiet click, opt-in.
- **Duplicate row or replay divergence - a finding** (level 3): the row is held amber with both hashes until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should hashes be shown in full to a student, or only the first difference?
- Is the archive desk a guided drill, or an expert view that only appears after a save-related failure?
- What is the most teachable way to show "same state, different row"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An in-place mutation changes the recomputed hash and is flagged when the cached hash does not.
- [ ] A `(run_id, tick, state_hash)` snapshot row is unique after a double commit.
- [ ] The manifest chain still verifies after a deduplicated commit.
- [ ] The observation cache is invalidated when the state version changes.
- [ ] Replaying the run reproduces the recorded hashes at every tick.
- [ ] The mutated field is named by its player label with its current value, never by a raw storage key on the desk.
- [ ] The commit preview shows tick, recomputed hash, cached hash and row-exists before the write, and the receipt stays on the desk afterwards.
- [ ] An absent cached hash reads "not cached", never zero or an empty string that looks like a match.
- [ ] At 360 px the hash pair and timeline do not overflow horizontally; every control is keyboard reachable and focus returns after Escape.
- [ ] Axe reports no serious/critical violations with the commit preview and a finding row open.

## Core dependencies (out of scope)

- Hash computation and canonicalization are core authority; the UI displays values and never computes them.
- Snapshot deduplication by key belongs to the run store; the UI reports the outcome.
- Manifest sealing and archive verification are persistence authority; the UI shows the first broken link.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
