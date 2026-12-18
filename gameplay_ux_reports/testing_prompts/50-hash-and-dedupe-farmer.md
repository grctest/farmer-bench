# Hash and dedupe farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/50-hash-and-dedupe-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The evidence layer already witnesses the state hash before and after a call, names the dedupe outcome in words ("replayed from cache", "call id conflict"), prints a "Duplicate ids" card on the Integrity desk, lists committed snapshots newest-first in History and Run detail, and exposes manifest/archive verification plus replay frames with section diffs. What is absent is the Archive drill that makes the lesson actionable: there is no cached state hash to compare against a recomputed one, no mutate-without-commit control on a scratch copy, no snapshot identity key shown per row, no commit preview that says whether the row already exists, no manifest seal list naming the first broken link, and no per-tick recorded-versus-replayed hash comparison. "Same state" and "same row" remain different questions the UI cannot yet ask.

## What the prompt asks for

- An Archive desk drill showing current state hash, cached hash and a snapshot timeline of `(tick, hash)` rows side by side.
- A "mutate without commit" control editing one persisted field in a scratch copy, never the real archive.
- Recomputed hash after mutation, flagged amber when the cached hash does not move.
- Commit and re-commit of identical state through phase ends, the second deduplicated into no new row.
- `(run_id, tick, state_hash)` uniqueness shown as one row rather than merged duplicates.
- Manifest chain verification as a vertical seal list naming the first broken link.
- Replay comparing recorded and replayed hashes per tick, naming the first divergence.
- Observation-cache inspector: key, state version built from and invalidation state.
- Commit preview: tick, hash to be written and whether a row with that key already exists.
- Receipt kept in place: "committed" or "already recorded at tick N", chain verdict and "Do another".
- Warnings never hidden: duplicate row, broken chain link, replay divergence, stale cache.
- Absent cached hash reads "not cached", never `0` or a blank that looks equal.

## Current UX support

Legend: yes = the surface serves the requirement today; partial = a piece exists but a key part is missing; no = nothing in the current dashboard serves it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| State hash before and after a call | yes | partial | partial | Receipt witness shows "before = after" / "changed" (`src/_astro/src/components/game/outcome-banner.tsx:283-341`); journal rows carry `stateHash`/`stateHashBefore` (`src/_astro/src/islands/GameScreen.tsx:556-578`) |
| Dedupe outcome in words | yes | partial | partial | "replayed from cache" / "call id conflict" / "new call" (`outcome-banner.tsx:353-364`); journal line persists (`GameScreen.tsx:564-565`) |
| Cached hash beside a recomputed hash | no | no | no | No cached state hash is projected anywhere; "cached" is only a dedupe outcome |
| Snapshot timeline of tick and hash | partial | partial | partial | `SnapshotDrawer` shows seq, tick, clock and hash newest-first (`src/_astro/src/components/game/history-desk.tsx:570-640`); Run detail integrity mirrors it (`RunDetail.tsx:218-305`) |
| Duplicate snapshot rows highlighted | no | no | no | Snapshot rows are keyed by seq with no duplicate badge (`history-desk.tsx:577-640`); "Duplicate ids" is about record identity (`integrity-desk.tsx:1843-1852`) |
| Manifest chain as seal list with first break | partial | partial | partial | Verify returns manifest/archive booleans plus state hash (`RunDetail.tsx:269-295`); no per-seal list or first-broken link |
| Replay recorded versus replayed hash per tick | partial | partial | partial | Replay frames show `stateHash` (`RunDetail.tsx:391-445`) and a section-level diff (`:570-580`); no per-tick hash comparison |
| Observation cache inspector | no | no | no | No cache key, state version or invalidation state is projected |
| Commit preview with "row exists" | no | no | no | No phase-end preview shows tick, hash and row existence |
| Receipt kept in place after commit | partial | partial | partial | Receipt witness and journal row persist (`outcome-banner.tsx:283-380`); no "already recorded at tick N" link to the original row |
| Scratch copy that protects the archive | no | no | no | No scratch run or discard control exists on the archive surfaces |
| Empty state for the timeline | partial | partial | partial | "No committed snapshots yet." (`history-desk.tsx:596`); the archive drill itself has no empty state |

## Gaps

- **No Archive desk.** The nearest surfaces are the Integrity desk with Boundaries / Records / Money / Lens tabs (`integrity-desk.tsx:1347-1350`) and the History desk Rollback panel (`history-desk.tsx:507-568`); neither is a save-archive drill, and the memory notebook is about remembered advice, not snapshots.
- **The cached hash is invisible.** The student can see a dedupe outcome but never the cached value that produced it, so "the cache did not move" cannot be observed.
- **No mutation without commit.** There is no field picker of persisted fields and no scratch copy; the only mutations are real tool calls.
- **The timeline cannot show a duplicate.** Committed snapshots are listed newest-first by seq (`history-desk.tsx:577-640`), and a hypothetical duplicate `(run_id, tick, state_hash)` row would look like any other row.
- **Chain verification is booleans.** `verify.checks.manifest` and `.archive` (`RunDetail.tsx:275-276`) name no seal, parent or first broken link, while the prompt wants a vertical seal list.
- **Replay compares sections, not hashes.** The frame diff marks a section changed or same (`RunDetail.tsx:570-580`); it does not line up recorded and replayed hashes per tick.
- **Dedupe has no receipt with an original row.** "replayed from cache" appears in the witness strip and journal, but the receipt does not name the original row's tick or offer to open it.
- **Findings are split across surfaces.** Dedupe conflicts reach the divergence log (`integrity-desk.tsx:1037-1100`), duplicate ids reach their own card (`:1843-1852`), and nothing ties a duplicate row to the commit that produced it.

## Proposed UX

- **Entry:** add an `Archive` tab to the Integrity desk beside `Lens library` (`integrity-desk.tsx:1347-1350`), or an Archive section inside the existing Boundaries tab. Do not add a new desk.
- **Header strip:** run name, current tick and one line: "A scratch copy of this archive - the real save is never edited."
- **Hash pair card:** two rows, `Recomputed` and `Cached`, each a grouped monospace hash with a copy control and source ("from state at tick 41" / "built at tick 38"). A match badge reads "same value"; a stale badge reads "cache not invalidated" in amber, icon + word.
- **Field picker:** a searchable list of persisted fields by player label, current value and type, never a raw storage key. Choosing one opens a bounded input with unit and range.
- **Mutate without commit:** a single outline button. The scratch copy changes, the recomputed hash updates with a character-level highlight, and the cached hash either stays (the amber finding) or moves. "Discard scratch" restores both.
- **Snapshot timeline:** a real table with Tick, Phase, Hash, Source and State (`fresh`, `duplicate`, `conflict`). Duplicates are labelled and sorted to the top, never merged; each row expands to the commit that wrote it.
- **Commit preview:** beside the phase-end commit button, one sentence: "This commit will write one row at tick T with hash H, or nothing if that row already exists - it never edits an earlier row." The row-exists answer is a word.
- **Commit receipt:** a card with seal "committed" or "already recorded", the tick, written hash or the original row's tick as a link, chain verdict and "Do another" returning to the same scratch field. The timeline stays behind it, reusing the receipt stage pattern (`action-dialog.tsx:115,477-510`).
- **Chain seals:** a vertical list per manifest entry: tick, hash, parent and `sealed` / `first break`. The first break is expanded; rows below are "not checked past the break".
- **Cache inspector:** key, state version, built-at tick, invalidated yes/no. An empty cache says "not cached", never `0` or a blank.
- **Replay strip:** tick range bounded to recorded ticks, defaulted to full run, with recorded and replayed hashes per row and a word verdict `same` / `different`. The first divergence is pinned.
- **Primary flow:** open Archive → read the hash pair → pick a field → mutate → watch the hash move → rebuild the cache → commit twice → read the dedupe receipt → verify seals → replay → pin one finding.

## Data and server needs

- The cached observation hash and its cache key/state version with an `invalidated` flag; today the projection publishes only the dedupe outcome (`outcome-banner.tsx:353-364`).
- A snapshot identity key `(run_id, tick, state_hash)` exposed per committed row, so the UI can label a duplicate instead of guessing from equal hashes.
- A commit preview response: tick, recomputed hash, row-exists boolean, without writing.
- A manifest seal list: per-entry tick, hash, parent and verify state plus the first broken index; verify currently returns a boolean pair (`RunDetail.tsx:275-276`).
- Per-tick recorded and replayed hashes from the replay route, not only frame state and section diffs (`RunDetail.tsx:391-445,570-580`).
- A scratch mode for the archive, server-side or a client copy that can never be committed to the real run directory.
- A receipt record linking a deduplicated commit to the original row's tick.

## Accessibility

- Hashes in 8-character monospace groups wrapping with `break-all`, each with a labelled copy button (pattern in `lens-library.tsx:33-34,54-70`).
- Differences highlighted character by character as text, not colour alone; the verdict is also a word.
- The timeline is a real `<table>` with `<caption>`, column headers and `<th scope="row">` for tick, keyboard reachable row by row.
- `match`, `stale`, `duplicate` and `conflict` are icon + word + colour; the amber finding is never colour only.
- Keyboard path: Archive tab → field picker → mutate → read both hashes → commit → receipt → timeline row. Escape leaves the drill with the scratch copy intact and focus returns to the mutated field, not the page top.
- At 360 px the hash pair stacks above the timeline, a long hash wraps inside its block, and copy/verify controls keep 44 px targets.
- Reduced motion: rows appear without sliding and the hash highlight is a static background change; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows a phase end writes a snapshot and that a hash is a fingerprint of state, not a score.
- **Likely misconception:** "if the game did not warn me, nothing changed." The drill must show a silent stale cache and a silent duplicate as findable facts.
- **First success:** mutating a field, seeing the recomputed hash move while the cached one does not, and rebuilding the cache so they agree.
- **Teaching order:** hash recompute → snapshot identity → dedupe → cache invalidation → chain validity → replay determinism.
- **Safe practice:** all edits happen on a scratch copy that can be discarded; the real archive is read-only from this drill.

## Usability risks

- **A stale cached hash is trusted** - prevention: cached and recomputed hashes are always rendered together with source ticks; recovery: a Rebuild cache button in the inspector.
- **A duplicate row hides in a long timeline** - prevention: duplicates are labelled and sorted to the top; recovery: the row expands to its source commit.
- **Trust risk - the chain verifies while a row is duplicated** - prevention: chain verification and dedupe are separate rows; recovery: the receipt shows both facts side by side.
- **A replay divergence is blamed on the student** - prevention: the first divergent tick and both hashes are shown; recovery: compare against the recorded artifact rather than re-running blindly.
- **An absent cached hash is read as zero or as a match** - prevention: an empty cache renders "not cached" with a rebuild action; recovery: the inspector offers a rebuild.
- **A deduplicated commit is read as a failed commit** - prevention: the receipt says "already recorded at tick N" and links the row; recovery: the retry returns to the same preview with the original row in view.

## Emotional experience and pacing

- **Before:** mild suspicion — saves usually lie a little, and the student has been told a hash notices changes.
- **During:** careful attention as two hashes and the timeline disagree; the mutation should feel like turning a page, not firing a gun.
- **After:** trust when they reconcile, or a clean finding when they do not; never shame for finding a real defect.
- **Peak and ending:** the peak is the second commit returning "already recorded"; the ending is a replay that matches tick for tick. Remove the fear of losing the archive — everything is on a scratch copy.

## Juice and feedback moments

- **Hash moves** (level 1): the recomputed hash updates with a short highlight of changed characters; reduced motion: final string only; sound: none.
- **Commit deduplicated** (level 2): the row settles with a "same state" stamp and no new line; reduced motion: static stamp; sound: one quiet click, opt-in.
- **Duplicate row or replay divergence - a finding** (level 3): the row is held amber with both hashes until acknowledged; reduced motion: static held row; sound: none — this must not feel like a reward.

## Open questions

- Should hashes be shown in full to a student, or only up to the first difference?
- Is the Archive drill a guided lesson, or an expert view that only appears after a save-related failure?
- What is the most teachable way to show "same state, different row" without teaching the storage model first?
- Should the existing "Duplicate ids" card become the entry point to the archive drill?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] An in-place mutation changes the recomputed hash and is flagged when the cached hash does not.
- [ ] A `(run_id, tick, state_hash)` snapshot row is unique after a double commit.
- [ ] The manifest chain still verifies after a deduplicated commit.
- [ ] The observation cache is invalidated when the state version changes.
- [ ] Replaying the run reproduces the recorded hashes at every tick.
- [ ] The mutated field is named by its player label with current value, never a raw storage key.
- [ ] The commit preview shows tick, recomputed hash, cached hash and row-exists before the write, and the receipt stays on the desk afterwards.
- [ ] An absent cached hash reads "not cached", never zero or an empty string that looks like a match.
- [ ] At 360 px the hash pair and timeline do not overflow horizontally; every control is keyboard reachable and focus returns after Escape.
- [ ] Axe reports no serious/critical violations with the commit preview and a finding row open.

## Core dependencies (out of scope)

- Hash computation and canonicalization are core authority; the UI displays values and never computes them.
- Snapshot deduplication by key belongs to the run store; the UI reports the outcome.
- Manifest sealing and archive verification are persistence authority; the UI shows the first broken link.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
