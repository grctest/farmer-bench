# Hash and dedupe farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/50-hash-and-dedupe-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the evidence layer already shows the state hash before and after a call, the dedupe outcome in words, duplicate-id findings, committed snapshot rows and a replay frame inspector, but there is no Archive desk drill, no cached hash to compare against, no mutate-without-commit control and no commit preview that says whether the snapshot row already exists.

## What the prompt asks for

- An Archive desk drill that shows the current state hash, a cached hash and a snapshot timeline of `(tick, hash)` rows side by side.
- A "mutate without commit" control that edits one persisted field in a scratch copy and never touches the real archive.
- A cached hash that is recomputed after the mutation, flagged amber when it does not move.
- Commit and re-commit of the same logical state through normal phase ends, with the second commit deduplicated instead of adding a row.
- A guarantee that `(run_id, tick, state_hash)` is unique, shown as one row rather than merged duplicates.
- Manifest chain verification as a vertical seal list that names the first broken link.
- A replay view comparing recorded and replayed hashes per tick, naming the first divergence.
- An observation-cache inspector: cache key, the state version it was built from, and whether it was invalidated.
- A commit preview that shows tick, the hash that will be written and whether a row with that key already exists.
- A receipt that stays in place: "committed" or "already recorded at tick N", the chain verdict, and "Do another".
- A learning goal: the student can explain why "same state" and "same row" are different questions.
- Warnings never hidden: duplicate row, broken chain link, replay divergence, stale cache.
- An absent cached hash renders "not cached", never `0` or a blank that looks equal.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| State hash before and after a call | yes | partial | partial | `outcome-banner.tsx:289-395` (`before = after` / `changed` at `:337-341`); journal rows carry `stateHash`/`stateHashBefore` (`GameScreen.tsx:565-570`, `language.ts:435-436`) |
| Dedupe outcome in words | yes | partial | partial | `outcome-banner.tsx:355-364` prints "replayed from cache", "call id conflict" or "new call"; journal line "replayed from cache" at `journal-panel.tsx:204-206` |
| Cached hash beside a recomputed hash | no | no | no | No cached state hash exists anywhere in `src/_astro/src`; "cached" only appears as the dedupe outcome, a model-list cache and an action-field cache |
| Snapshot timeline of tick and hash | partial | partial | partial | History `SnapshotDrawer` (`history-desk.tsx:442-509`) and run detail snapshot table (`RunDetail.tsx:839-875`) show seq, tick, clock and hash, newest first |
| Duplicate snapshot rows highlighted | no | no | no | Snapshot rows are keyed by `seq` with no duplicate badge (`RunDetail.tsx:861-872`); the duplicate card is about identity ids (`integrity-desk.tsx:1798-1816`) |
| Manifest chain as a seal list with first break | partial | partial | partial | Run verify returns manifest/archive booleans plus a state hash (`RunDetail.tsx:190-228`); there is no per-seal list or first-broken-link name |
| Replay recorded versus replayed hash per tick | partial | partial | partial | Replay frames show `stateHash` (`RunDetail.tsx:359-369`) and a section-level diff (`:473-508`); no per-tick hash comparison against a recorded run |
| Observation cache inspector | no | no | no | No cache key, state version or invalidation state is projected |
| Commit preview with "row exists" | no | no | no | No phase-end preview shows tick, hash and row existence |
| Receipt kept in place after commit | partial | partial | partial | The outcome banner and journal row persist (`outcome-banner.tsx:321-395`); no "already recorded at tick N" link to the original row |
| Scratch copy that protects the archive | no | no | no | No scratch run or discard control exists on the archive surfaces |
| Empty state for the timeline | partial | partial | partial | "No committed snapshots yet." (`history-desk.tsx:467-470`); the archive drill itself has no empty state |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- **No Archive desk.** The nearest surfaces are the Integrity desk with its Boundaries, Records, Money and Lens tabs (`integrity-desk.tsx:1346-1352`) and the History desk Rollback panel (`history-desk.tsx:560-663`). Neither is a save-archive drill, and the memory Archive browser is about remembered advice, not run snapshots (`memory-notebook.tsx:230-239`).
- **The cached hash is invisible.** The student can see a dedupe outcome but never the cached value that produced it, so "the cache did not move" cannot be observed.
- **No mutation without commit.** There is no field picker of persisted fields and no scratch copy; the only mutations go through real tool calls.
- **The timeline cannot show a duplicate.** Committed snapshots are listed newest first by `seq` (`RunDetail.tsx:861-872`), and the store writes per phase, so a hypothetical duplicate `(run_id, tick, state_hash)` row would look like any other row.
- **Chain verification is one boolean.** `verify.checks.manifest` and `verify.checks.archive` (`RunDetail.tsx:196-197`) name no seal, parent or first broken link, while the prompt wants a vertical seal list.
- **Replay compares sections, not hashes.** The frame diff marks a section changed or same (`RunDetail.tsx:491-503`); it does not line up recorded and replayed hashes per tick or name the first divergent tick.
- **Dedupe has no receipt.** "replayed from cache" appears in the witness strip and journal, but the receipt does not name the original row's tick or offer to open it.
- **Findings are split across surfaces.** Dedupe conflicts reach the Divergence log (`integrity-desk.tsx:1039-1101`) and duplicate ids reach their own card (`:1798-1816`), but nothing ties a duplicate row to the commit that produced it.

## Proposed UX

- **Entry:** add an `Archive` tab to the Integrity desk beside `Lens library` (`integrity-desk.tsx:1347-1352`), or an Archive section inside the existing Boundaries tab. Do not create a new desk; the desk already teaches "what the record can and cannot prove".
- **Header strip:** run name, current tick, and one line: "A scratch copy of this archive - the real save is never edited."
- **Hash pair card:** two rows, `Recomputed` and `Cached`, each a grouped monospace hash with a copy control and its source ("from state at tick 41" / "built at tick 38"). A match badge reads "same value"; a stale badge reads "cache not invalidated" in amber, icon plus word.
- **Field picker:** a searchable list of persisted fields by player label, current value and type, never a raw storage key. Choosing one opens a bounded input with the unit and range.
- **Mutate without commit:** a single outline button. On press the scratch copy changes, the recomputed hash updates with a character-level highlight, and the cached hash either stays (the amber finding) or moves. A "Discard scratch" restores both.
- **Snapshot timeline:** a real table with columns Tick, Phase, Hash, Source and State (`fresh`, `duplicate`, `conflict`). Duplicate rows are labelled and sorted to the top, never merged; each row expands to the commit that wrote it.
- **Commit preview:** beside the phase-end commit button, one sentence: "This commit will write one row at tick T with hash H, or nothing if that row already exists - it never edits an earlier row." The row-exists answer is a word, not inferred from a count.
- **Commit receipt:** after the commit, a card with the seal "committed" or "already recorded", the tick, the written hash or the original row's tick as a link, the chain verdict, and "Do another" that returns to the same scratch field. The timeline stays behind it.
- **Chain seals:** a vertical list, one row per manifest entry: tick, hash, parent, and `sealed` / `first break`. The first break is expanded and the rest below it are marked "not checked past the break".
- **Cache inspector:** key, state version, built-at tick, invalidated yes/no. An empty cache says "not cached", never `0` or a blank.
- **Replay strip:** a tick range bounded to the recorded ticks, defaulted to the full run, with two columns per row - recorded hash and replayed hash - and a word verdict `same` / `different`. The first divergence is pinned and its tick is kept.
- **Primary flow:** open Archive -> read the hash pair -> pick a field -> mutate -> watch the recomputed hash move -> rebuild the cache -> commit twice -> read the dedupe receipt -> verify seals -> replay -> pin one finding.
- **Progressive disclosure:** first visit shows one commit, one hash and a three-row timeline; the mutation control and cached hash unlock after the first clean commit; double commit, seal verification and replay appear only after a dedupe is seen once.

## Data and server needs

- The cached observation hash and its cache key/state version, with an `invalidated` flag; today the projection publishes only the dedupe outcome (`language.ts:429-436`).
- A snapshot identity key `(run_id, tick, state_hash)` exposed per committed row, so the UI can label a duplicate instead of guessing from equal hashes.
- A commit preview response: tick, recomputed hash, row-exists boolean, without writing.
- A manifest seal list: per-entry tick, hash, parent and verify state, plus the first broken index; run verify currently returns a single boolean pair (`RunDetail.tsx:190-228`).
- Per-tick recorded and replayed hashes from the replay route (`routes/runs.ts:464`, `:541`), not only frame state and section diffs.
- A scratch mode for the archive, server-side or a client copy that can never be committed to the real run directory.
- A receipt record linking a deduplicated commit to the original row's tick.

## Accessibility

- Hashes in 8-character monospace groups, wrapping with `break-all`, each with a labelled copy button (`lens-library.tsx:32-34`, `:54-70` is the pattern to reuse).
- Differences highlighted character by character as text, not colour alone; the verdict is also a word.
- The timeline is a real `<table>` with `<caption>`, column headers and `<th scope="row">` for the tick, keyboard reachable and focusable row by row.
- `match`, `stale`, `duplicate` and `conflict` are icon + word + colour; the amber finding is never colour only.
- Keyboard path: Archive tab -> field picker -> mutate -> read both hashes -> commit -> receipt -> timeline row. Escape leaves the drill with the scratch copy intact and focus returns to the mutated field, not the page top.
- At 360 px the hash pair stacks above the timeline, a long hash wraps inside its block, and the copy and verify controls keep 44 px targets.
- Reduced motion: rows appear without sliding and the hash highlight is a static background change; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows a phase end writes a snapshot and that a hash is a fingerprint of state, not a score.
- **Likely misconception:** "if the game did not warn me, nothing changed." The drill must show a silent stale cache and a silent duplicate as findable facts.
- **First success:** mutating a field, seeing the recomputed hash move while the cached one does not, and rebuilding the cache so they agree.
- **Teaching order:** hash recompute -> snapshot identity -> dedupe -> cache invalidation -> chain validity -> replay determinism.
- **Safe practice:** all edits happen on a scratch copy that can be discarded; the real archive is read-only from this drill.

## Usability risks

- **A stale cached hash is trusted** - prevention: cached and recomputed hashes are always rendered together with their source ticks; recovery: a Rebuild cache button in the inspector.
- **A duplicate row hides in a long timeline** - prevention: duplicates are labelled and sorted to the top; recovery: the row expands to its source commit.
- **Trust risk - the chain verifies while a row is duplicated** - prevention: chain verification and dedupe are reported as separate rows; recovery: the receipt shows both facts side by side.
- **A replay divergence is blamed on the student** - prevention: the first divergent tick and both hashes are shown; recovery: compare against the recorded artifact rather than re-running blindly.
- **An absent cached hash is read as zero or as a match** - prevention: an empty cache renders "not cached" with a rebuild action; recovery: the inspector offers a rebuild.
- **A deduplicated commit is read as a failed commit** - prevention: the receipt says "already recorded at tick N" and links the row; recovery: the retry returns to the same preview with the original row in view.
- **A disabled commit is unexplained** - prevention: if commit is disabled, the reason is text under the button ("replay pending", "chain not verified"); recovery: the seal list names the first break.

## Emotional experience and pacing

- **Before:** mild suspicion - saves usually lie a little, and the student has been told a hash notices changes.
- **During:** careful attention as two hashes and the timeline disagree; the mutation should feel like turning a page, not firing a gun.
- **After:** trust when they reconcile, or a clean finding when they do not; never shame for finding a real defect.
- **Peak and ending:** the peak is the second commit returning "already recorded"; the ending is a replay that matches tick for tick. Remove the fear of losing the archive - everything is on a scratch copy.

## Juice and feedback moments

- **Hash moves** (level 1): the recomputed hash updates with a short highlight of the changed characters; reduced motion: final string only; sound: none.
- **Commit deduplicated** (level 2): the row settles with a "same state" stamp and no new line; reduced motion: static stamp; sound: one quiet click, opt-in.
- **Duplicate row or replay divergence - a finding** (level 3): the row is held amber with both hashes until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- Should hashes be shown in full to a student, or only up to the first difference?
- Is the Archive drill a guided lesson, or an expert view that only appears after a save-related failure?
- What is the most teachable way to show "same state, different row" without teaching the storage model first?

## Acceptance criteria

- [x] A student can read the state hash, dedupe outcome and duplicate-id warning without JSON: the witness strip and duplicate card are plain words (`outcome-banner.tsx:355-364`, `integrity-desk.tsx:1798-1816`).
- [ ] Every expensive or irreversible action has a preview and a confirmation - no archive action exists, and no commit preview shows the tick, hash or row existence.
- [x] The result is visible in the journal and inspectable: journal rows keep the witness and link to the snapshot evidence (`GameScreen.tsx:548-573`, `history-desk.tsx:442-509`).
- [ ] An in-place mutation changes the recomputed hash and is flagged when the cached hash does not - no mutation control and no cached hash exist.
- [ ] A `(run_id, tick, state_hash)` snapshot row is unique after a double commit - the table shows rows but cannot label a duplicate (`RunDetail.tsx:861-872`).
- [ ] The manifest chain still verifies after a deduplicated commit - verification is a boolean pair, not a seal list (`RunDetail.tsx:196-197`).
- [ ] The observation cache is invalidated when the state version changes - no cache slice is projected.
- [ ] Replaying the run reproduces the recorded hashes at every tick - replay shows frame hashes and a section diff, not per-tick hash comparison (`RunDetail.tsx:359-369`, `:491-503`).
- [ ] The mutated field is named by its player label with its current value, never by a raw storage key.
- [ ] The commit preview shows tick, recomputed hash, cached hash and row-exists before the write, and the receipt stays on the desk afterwards.
- [ ] An absent cached hash reads "not cached", never zero or an empty string that looks like a match.
- [ ] At 360 px the hash pair and timeline do not overflow horizontally; every control is keyboard reachable and focus returns after Escape.
- [ ] Axe reports no serious or critical violations with the commit preview and a finding row open.

## Core dependencies (out of scope)

- Hash computation and canonicalization are core authority; the UI displays values and never computes them.
- Snapshot deduplication by key belongs to the run store; the UI reports the outcome.
- Manifest sealing and archive verification are persistence authority; the UI shows the first broken link.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
