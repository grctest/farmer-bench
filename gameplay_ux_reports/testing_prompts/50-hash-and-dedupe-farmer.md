# Snapshot hashing and dedupe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/50-hash-and-dedupe-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the run store already dedupes snapshot rows by `(run_id, tick, state_hash)` and the run bench exposes a state hash, replay frames and a verify button, but no player surface pairs a recomputed hash with a cached one, reports a deduplicated commit, inspects the observation cache, or compares recorded versus replayed hashes tick by tick.

## What the prompt asks for

- Recompute `stateHash` and the cached canonical hash after an in-place mutation instead of returning a stale cached value.
- Keep one snapshot row per `(run_id, tick, state_hash)`; a second commit of identical state writes no second row.
- Keep manifest and archive verification valid after a deduplicated commit.
- Invalidate the observation cache when the underlying state version changes.
- Replay the deduplicated run and reproduce identical hashes at every recorded tick.
- Teach the difference between "same state" and "same row".
- An Archive desk drill with the current hash, the cached hash, a `(tick, hash)` timeline and a "mutate without commit" control on a scratch copy.
- An Integrity desk seal list and a Replay view for the same run.
- Manual save/commit tools with the raw hash and a "read cached hash" action.
- AI job view showing the mutation, the commit, hash before and after, and written versus deduplicated.
- A hash pair with a match or stale badge; duplicates highlighted rather than merged.
- Cache inspector: key, state version, invalidated yes/no.
- Replay strip: recorded versus replayed hash per tick, first divergence named.
- Empty state: "No snapshots yet. End a phase to commit the first one."
- Commit preview: tick, hash to be written, whether the row already exists.
- Result copy: "committed once" or "deduplicated - identical state already recorded at tick N".
- Amber "cache not invalidated" warning; never hide a duplicate row, broken link or replay divergence.
- Progressive unlocks: one commit -> mutation and cached hash -> double commit, chain and replay.
- Automation commits use the same dedupe key; the job view separates written from deduplicated.
- Hashes monospaced and grouped with copy; differences highlighted as text; match/stale/duplicate as icon + word + color.
- Timeline is a real keyboard-reachable table; replay says "same" or "different" in words.
- Reduced motion removes slides; sound is opt-in.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Recompute hash after an in-place mutation | no | no | no | No mutation-without-commit control exists; `snapshotCached` reuses a hash keyed by state identity (`dispatcher.ts:655-680`) and re-verifies only under `FARMBENCH_VERIFY_CACHE=1` (`dispatcher.ts:548-552`) |
| Snapshot identity and dedupe | no | no | partial | The store reuses an existing row and returns its id silently (`snapshot-storage.ts:74-83`) behind the dedupe index (`migrations.ts:196-201`); the bench shows only a count (`RunDetail.tsx:153`) |
| Chain validity after dedupe | no | no | partial | The Verify button returns manifest/archive booleans plus a state hash (`RunDetail.tsx:177-200`; `routes/runs.ts:674-702`); no seal list or first broken link |
| Cache invalidation | no | no | no | Canonical subtree cache with a mutation guard (`canonical.ts:16-24, 120-130`), observation body cache (`prompt.ts:484, 611-615`) and session snapshot cache (`dispatcher.ts:548-552`) are all unexposed |
| Replay determinism | no | no | partial | Replay frames list recorded hashes (`RunDetail.tsx:332-341`; `protocol.ts:189-195`), but there is no replayed hash to compare |
| Hash pair with stale badge | no | no | no | One hash appears in the manifest (`RunDetail.tsx:276`) and frame strip (`RunDetail.tsx:339`); no cached counterpart |
| Snapshot timeline with duplicates | no | no | partial | Frame list and pager exist (`RunDetail.tsx:284-415`); no source column and no duplicate marking because the store dedupes before insert |
| Seal list with verify state | no | no | no | The manifest is a flat key/value card (`RunDetail.tsx:250-279`); the archive root hash exists (`archive.ts:137-158`) with no entry list |
| Cache inspector | no | no | no | Nothing renders a cache key, its state version or an invalidation verdict |
| Replay strip with first divergence | no | no | no | `FrameDiffView` carries `fromHash`/`toHash` (`protocol.ts:222-228`) but the table renders only section/changed/summary (`RunDetail.tsx:455-479`) |
| Archive empty state | no | no | no | Replay says "No frames yet." (`RunDetail.tsx:320-322`), not the drill copy |
| Commit preview | no | partial | no | `PreviewResult` carries `stateChanged` and `changedSections` (`protocol.ts:1240-1248`); `previewDigest` is computed (`dispatcher.ts:1312`; `dry-run.ts:37-53`) and dropped at the wire |
| Deduplicated result message | no | no | no | Nothing reports dedupe; the store simply returns the existing id (`snapshot-storage.ts:82`) |
| Automation written versus deduplicated | no | no | no | The job view is logs and a job list (`AIScreen.tsx:930-1010`), with no commit accounting |
| Never hide a finding | partial | partial | partial | The Integrity desk shows duplicate record ids across kinds (`integrity-desk.tsx:316-334`; `integrity-plan.ts:330-344`), an adjacent but different check; no hash finding |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- There is no Archive desk: the game's Integrity desk audits record links, NAV residual, collateral and duplicate record ids (`integrity-desk.tsx:246-585`), not snapshot identity.
- The cached hash is invisible even though it exists as a session snapshot cache (`dispatcher.ts:655-680`) and a canonical subtree cache (`canonical.ts:16`).
- Dedupe is silent by design in the store (`snapshot-storage.ts:74-83`); no envelope field distinguishes written from reused, so the journal and job view cannot report it.
- `previewDigest` is computed for every preview (`dispatcher.ts:1312`) but `PreviewResult` omits it (`protocol.ts:1240-1248`).
- Frame diff hashes are already on the wire (`routes/runs.ts:434-435`) and unrendered (`RunDetail.tsx:446-481`).
- Verify collapses three checks into booleans (`RunDetail.tsx:190-199`); the first broken manifest or archive entry is never named.
- There is no in-game replay: Replay lives only on the run bench (`RunDetail.tsx:284`), while the game's History desk offers transcript, timeline and inbox (`history-desk.tsx:17-23`).
- There is no scratch-copy mutation control; the only mutation path is a real action on the live session (`GameScreen.tsx` action dialog).
- Hash teaching copy is absent: the glossary has no hash, snapshot or seed term (`glossary.ts:21-423`).
- Progression, the automation drill and the archive empty state have no host screen.

## Proposed UX

- **Archive desk** in the Farm Office under Integrity, opened from a "Save archive" card that also appears when a verify fails.
- **Hash pair header**: "State hash (recomputed)" and "Cached hash" side by side, monospaced and grouped in 8-character blocks, with a "match" badge or an amber "stale - cache not invalidated" badge and a "Rebuild cache" verb.
- **Snapshot timeline** table: tick, short hash, source (phase end / retry / automation) and a duplicate badge; duplicates sort to the top and stay listed rather than merged.
- **Chain seals** column: each manifest and archive entry with path, hash, parent hash and a valid/broken badge; the first broken seal expands with both hashes.
- **Cache inspector** drawer: cache key, the state version it was built from, the current state version and a verdict of "invalidated" or "stale".
- **Replay strip**: one row per tick with recorded hash, replayed hash and a "same"/"different" word; the first divergence is pinned with both values.
- **Mutation lab**: a scratch-run banner, a field picker, a value input and "Mutate without commit"; the real commit stays on the phase end.
- **Pre-commit sheet**: tick, the hash that will be written and "a row with this key already exists at tick N" when it does.
- **Primary flow**: open Archive desk -> read the pair -> mutate a scratch field -> watch the recomputed hash move while the cached one holds -> rebuild the cache -> end the phase twice -> read "deduplicated" -> verify seals -> replay -> compare.
- **Result copy** exactly as asked: "committed once" or "deduplicated - identical state already recorded at tick N".
- **Finding row**: a duplicate row, broken seal or replay divergence is held amber with both hashes until acknowledged.
- **Progressive disclosure**: first visit shows one commit and the timeline; after the first phase end the mutation lab and cache inspector appear; after the first duplicate the double commit, seals and replay unlock.
- **Automation strip**: written and deduplicated counts for the last automated commit, using the same dedupe key as the player.
- **Empty state**: "No snapshots yet. End a phase to commit the first one."

## Data and server needs

- Add `previewDigest` to `PreviewResult` (`protocol.ts:1240-1248`) from the value already computed at `dispatcher.ts:1312`.
- Add a snapshot commit outcome `{ written, snapshotId, tick, stateHash }` to `ToolEnvelopeSummary` (`protocol.ts:1221-1229`) from `writeSnapshotImpl` (`snapshot-storage.ts:74-106`).
- Publish the cached and recomputed hash pair plus a cache verdict on session diagnostics (`dispatcher.ts:548-552, 655-680`).
- Extend `/api/runs/:runRef/verify` (`routes/runs.ts:674-702`) to return per-entry seal results and the first broken link instead of one boolean.
- Return a replayed hash per frame, or an explicit "not re-executed" state, and render `fromHash`/`toHash` (`protocol.ts:222-228`).
- Expose the observation body cache key and version (`prompt.ts:484, 611-615`) on a diagnostics surface.
- Keep `redactSeeds`: hashes are not seeds, and seed values stay hidden (`observation.ts:65-86`).
- Any cache or replay value the server does not publish renders "not reported", never a UI-computed hash.

## Accessibility

- Hashes are monospace and grouped in 8-character blocks with a copy button, following the Copy id pattern (`integrity-desk.tsx:600-611`); differences are marked with a text caret and a word, not color.
- Match, stale, duplicate and written badges are icon + word + color; the timeline says "duplicate" in words.
- The timeline and seal list are real tables with `<th scope="row">` row headers (`integrity-desk.tsx:373-378`), reachable in DOM order, with the hash as the row header.
- The replay strip exposes "same" or "different" as text per tick, and the first divergence receives focus.
- Reduced motion: rows appear without sliding and hashes never count up; sound stays opt-in.
- Units are explicit: ticks, snapshot counts, and cents with a currency label for any NAV residual.

## Player mental model and learnability

- **Prerequisites:** a phase end writes a snapshot, and a hash is a fingerprint of the whole state.
- **Likely misconception:** "if the game did not warn me, nothing changed" - the drill shows that a silent stale cache and a silent duplicate are both findable.
- **First success:** mutating a scratch field, seeing the recomputed hash move while the cached hash does not, and rebuilding the cache.
- **Teaching order:** hash recompute -> snapshot identity -> dedupe -> cache invalidation -> chain validity -> replay determinism.
- **Safe practice:** a scratch run where every mutation is discarded; the real archive is never edited.

## Usability risks

- **A stale cached hash is trusted** - prevention: both hashes always render together with a word badge; recovery: the Rebuild cache verb and the cache inspector.
- **A duplicate row hides in a long timeline** - prevention: duplicates are labelled and sorted to the top; recovery: open the row's source and re-commit deliberately.
- **Trust risk - the chain verifies while a row is duplicated** - prevention: chain verdict and dedupe verdict are separate rows, never one green check; recovery: the timeline shows both facts.
- **A replay divergence is blamed on the student** - prevention: the first divergent tick and both hashes are shown; recovery: compare against the recorded artifact instead of memory.

## Emotional experience and pacing

- **Before:** mild suspicion - saves usually lie a little.
- **During:** careful attention as the two hashes and the timeline disagree.
- **After:** trust when they reconcile; a clean, calm finding when they do not.
- **Peak and ending:** the peak is the duplicate commit returning "already recorded"; the ending is a replay that matches tick for tick. Remove the fear of losing the archive - everything happens on a scratch copy.

## Juice and feedback moments

- **Hash moves** (level 1): the recomputed hash updates with a 120 ms highlight of the changed characters; reduced motion: final string only; sound: none.
- **Commit deduplicated** (level 2): the row settles with a "same state" stamp and no new line; reduced motion: static stamp; sound: one quiet click, opt-in.
- **Duplicate row or replay divergence - a finding** (level 3): the row is held amber with both hashes until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should hashes be shown in full to a student, or only the first difference?
- Is the Archive desk a guided drill, or an expert view that appears only after a save-related failure?
- What is the most teachable way to show "same state, different row" - a merged timeline or two aligned columns?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An in-place mutation changes the recomputed hash and is flagged when the cached hash does not.
- [ ] A `(run_id, tick, state_hash)` snapshot row is unique after a double commit.
- [ ] The manifest chain still verifies after a deduplicated commit.
- [ ] The observation cache is invalidated when the state version changes.
- [ ] Replaying the run reproduces the recorded hashes at every tick.

## Core dependencies (out of scope)

- Hash computation and canonicalization are core authority (`canonical.ts:10-80`); the UI displays values and never computes them.
- Snapshot deduplication by key belongs to the run store (`snapshot-storage.ts:74-83`; `migrations.ts:196-201`); the UI reports the outcome.
- Manifest and archive verification are persistence authority (`run-manifest.ts:77-130`; `archive.ts:226-258`); the UI shows the first broken link.
- Replay execution is a runner/persistence capability (`replay-cursor.ts`); the UI compares published frames.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - There is no Archive desk: the game's Integrity desk audits record links, NAV residual, collateral and duplicate record ids (`integrity-desk.tsx:246-585`), not snapshot identity.
  - The cached hash is invisible even though it exists as a session snapshot cache (`dispatcher.ts:655-680`) and a canonical subtree cache (`canonical.ts:16`).
  - Dedupe is silent by design in the store (`snapshot-storage.ts:74-83`); no envelope field distinguishes written from reused, so the journal and job view cannot report it.
  - `previewDigest` is computed for every preview (`dispatcher.ts:1312`) but `PreviewResult` omits it (`protocol.ts:1240-1248`).
  - Frame diff hashes are already on the wire (`routes/runs.ts:434-435`) and unrendered (`RunDetail.tsx:446-481`).
  - Verify collapses three checks into booleans (`RunDetail.tsx:190-199`); the first broken manifest or archive entry is never named.
  - There is no in-game replay: Replay lives only on the run bench (`RunDetail.tsx:284`), while the game's History desk offers transcript, timeline and inbox (`history-desk.tsx:17-23`).
  - There is no scratch-copy mutation control; the only mutation path is a real action on the live session (`GameScreen.tsx` action dialog).
  - Hash teaching copy is absent: the glossary has no hash, snapshot or seed term (`glossary.ts:21-423`).
  - Progression, the automation drill and the archive empty state have no host screen.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
