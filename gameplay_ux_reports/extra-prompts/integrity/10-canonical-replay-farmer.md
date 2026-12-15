# Canonical replay - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/10-canonical-replay-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - canonical hashing is one source (`core/canonical.ts:56`, `facade.ts:444-449`), the journal, outcome banner and replay frames all show state hashes, and the Runs page has a read-only manifest verify with a separate state-invariant verdict (`runs.ts:828-879`, `RunDetail.tsx:729-789`), but no surface names the hash "canonical", compares a replay against a reference end hash, names the first divergence, re-runs a seed, or separates "hash matches" from "domain valid" as two visible lines.

## What the prompt asks for

- The canonical state hash before and after an action, one value, never several.
- The facade hash is the canonical hash, not a second opinion.
- A replay reproduces the run frame by frame, or names the first divergent frame.
- A sealed manifest is checked against the recorded hash before "verified" is said.
- The same seed run twice compares byte for byte.
- A hash-valid but domain-invalid state is flagged as its own thing, not folded into a pass.
- A hash chip with a "canonical" badge and Copy; a replay timeline with frame, action, hash and match/mismatch; a manifest card with sealed and recorded hashes; a re-run compare; a domain gap card on two lines.
- A replay preview (frames to read, expected end hash, nothing written) before Start, and a persistent receipt.
- Honest unavailable states: "unavailable", never "verified".
- Grouped monospace hashes, keyboard grid, icon + word states, 360 px wrapping, 44 px Copy and Verify.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hash before/after an action | partial | partial | partial | Witness strip `before → after` (`outcome-banner.tsx:289-343`); preview digest (`action-dialog.tsx:489-500`) |
| One canonical value, labelled | partial | partial | partial | One hash per result, but no "canonical" badge or source; `stateHash` comes from `facade.ts:444-449` |
| Replay reproduces frames | no | no | partial | Frame list with hashes (`RunDetail.tsx:311-368`); no reference end hash or match verdict |
| First divergence named | no | no | no | Diff is arbitrary from/to sections (`RunDetail.tsx:386-421`, `runs.ts:484-518`) |
| Manifest verified honestly | no | no | partial | Verify button, manifest/archive/state-hash rows (`RunDetail.tsx:139-228`, `:729-789`) |
| Re-run the seed and compare | no | no | no | No rerun route or control; baseline rerun is a CLI operation (`baseline-evidence.ts:4-5`) |
| Hash-valid vs domain-invalid | no | no | partial | `stateInvariants` verdict shown under Boundaries (`RunDetail.tsx:766-788`, `protocol.ts:715-725`) |
| Frame attributed to an action | partial | no | partial | Journal entries carry the hash of a call (`journal-panel.tsx:428-437`); replay frames carry no action |
| Grouped, copyable hash | no | no | partial | `shortHash` only in the banner (`format.ts:45-47`); lens library groups and copies (`lens-library.tsx:36-75`) |
| Unavailable check says so | partial | no | partial | `stateHash: null` renders "not published" (`RunDetail.tsx:760-764`); no unavailable frame cell |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The canonical source is singular and clean: `stateHash(state)` is `canonicalHash(state)` (`facade.ts:444-449`), snapshots use it (`:431-441`), and the verify route returns `canonicalHash(latest)` (`runs.ts:872`). The UI never says which function produced the value, so a student cannot tell canonical from cached.
- The witness strip is the best in-game hash surface (`outcome-banner.tsx:289-343`), but it shows a 12-character truncation with the full value only in a `title`, no Copy, and no "canonical" word.
- The journal chip is the same: `state {shortHash}` with the full hash in `title` (`journal-panel.tsx:428-437`).
- `ReplayPanel` shows frame index, tick, day, phase and hash (`RunDetail.tsx:359-368`) with Previous/Next paging (`:422-437`), but no expected hash, no match mark and no end hash; a page of frames has no way to say "this is the run" or "this diverged".
- The diff control asks for two raw numbers (`from`, `to` inputs at `RunDetail.tsx:386-407`) and returns section summaries (`changed` / `same`) - it is a state diff, not a replay comparison, and it never names a first divergence.
- The verify route compares the manifest with the latest state and catalog (`runs.ts:836-844`, `run-manifest.ts:77-135`) and returns one boolean; the manifest card never shows the sealed hash and the recorded hash side by side before the word "verified".
- `stateInvariants` is a genuine second check (`runs.ts:849-863`), but it lives inside the same verify card as the hash; there is no two-line gap card and no labelled probe.
- There is no re-run of a seed, no side A / side B compare and no byte-for-byte claim; `baseline-evidence.ts:4-5` states the rerun is a CLI operation with no stored artifact.
- Frame attribution is missing: `ReplayFrameView` carries index, tick, day, phase, hash (`protocol.ts:220-226`) but no action, though the decision trace already groups tool calls per round (`decision-trace.ts:107-158`).
- `ReplayPage` has no `expectedEndHash`, no per-frame `matches` and no `unavailable` state (`protocol.ts:228-232`); a missing hash would render as an empty cell.

## Proposed UX

- **Hash chip** in the Guided Farm HUD footer and the action result: `⛓ State 9f3a… · canonical`, with Copy and a source tooltip "engine canonical hash of the committed state". It changes once per committed action, never mid-call.
- **Replay view** (Runs > Replay) with a preview card before anything runs: "Reads 142 frames, ends at hash 9f3a. Nothing is written." Start is enabled only after the preview; the range defaults to the full run and is bounded by the timeline.
- **Replay stamp** after the read: `142 of 142 frames reproduced · end hash 9f3a · manifest verified` or `First divergence at frame 87: expected A, got B`, with a button that opens frame 87.
- **Frame grid**: index, action, hash, and a match / mismatch / unavailable cell with icon + word. Up/down moves, Enter opens the frame's action and hash, Escape returns to the index.
- **Manifest card**: sealed hash and recorded hash on two labelled rows, then the verdict; Verify is a verb with a pending state, and "verified" never appears before both values do.
- **Re-run compare**: "Run this seed again" creates a second run; side A and side B show their end hashes and the first differing frame, or "identical frames, identical end hash".
- **Domain gap card**: `Hash matches` on one line and `Invariant failed` on the next, never merged into a pass; the invariant message is quoted verbatim.
- **Primary flow:** notice the hash chip -> act once -> see the hash change once -> open Replay -> read the preview -> replay -> read the stamp -> if divergent, open the first bad frame -> if clean, verify the manifest.
- **Empty state:** "No replay yet. Finish a run to build its timeline."

## Data and server needs

- Extend `ReplayPage` (`protocol.ts:228-232`) with `expectedEndHash`, `manifestStateHash` and per-frame `matches: boolean | null` computed server-side from the stored frames, never by the client.
- The replay route already has every snapshot and its hash (`runs.ts:520-534`); the comparison is a server-side scan for the first mismatch, returned as `{ firstDivergence?: { index, expectedHash, actualHash } }`.
- Add a rerun route or a stored rerun artifact; today the rerun is a CLI operation with no persisted output (`baseline-evidence.ts:4-5`).
- Surface the source of the hash: `canonical` when it came from `stateHash` (`facade.ts:444-449`) or the verify route (`runs.ts:872`), never a cached NAV hash.
- Expose the domain-validity verdict separately from the manifest check in `VerifyRunView` (`protocol.ts:708-725`); the values already exist.
- Frame action attribution needs the transcript's round tool calls joined to the frame tick (`decision-trace.ts:107-158`); `ReplayFrameView` has no action field.
- `redactSeeds` leaves hashes untouched; no redaction change.

## Accessibility

- Hashes render in grouped 8-character blocks (`groupedHash`, `lens-library.tsx:36-39`), with the short form labelled "short" and Copy yielding the full value.
- The frame view is a grid with row and column headers; a divergent frame is reachable from its index and from the stamp.
- Match, mismatch and unavailable are icon + word, never colour alone; the word is in the accessible name.
- 360 px: hashes wrap in grouped chunks with no horizontal scroll; Copy and Verify are 44 px targets named "Copy hash 9f3a…" and "Verify manifest".
- Reduced motion: the timeline does not auto-scroll; sound is opt-in.
- Plain words first: "same result" before "bit-identical", "check the seal" before "verify manifest".

## Player mental model and learnability

- **Prerequisites:** the student knows that the same seed and the same actions should produce the same run.
- **Likely misconception:** "the hash matches, so the farm is valid" - the domain gap card keeps the two checks on separate lines.
- **First success:** a replay that ends on the same hash as the run, with every frame marked match.
- **Teaching order:** hash chip -> replay -> manifest -> re-run -> domain gap.
- **Safe practice:** replay, diff and compare are read-only; the validity probe runs on a practice state, and nothing is written by a replay.

## Usability risks

- **A matching hash is read as a valid state** - prevention: a separate validity line; recovery: the gap card with the invariant message.
- **A frame mismatch is read as a different run** - prevention: both hashes and the frame index in one row; recovery: open the frame.
- **A manifest is trusted without verification** - prevention: sealed and recorded hashes shown before the verdict; recovery: re-verify.
- **Trust risk: a "verified" badge with no verifier** - prevention: the verify action, its pending state and the hash pair; recovery: report the mismatch.
- **A truncated hash is mistaken for another run's** - prevention: the short form is labelled and Copy yields the full hash; recovery: open the manifest card with both values.
- **A missing frame hash reads as a match** - prevention: the cell says "unavailable", never blank or a check; recovery: the export keeps the frame with its gap named.

## Emotional experience and pacing

- **Before:** expectant - a run should be repeatable like a recipe.
- **During:** forensic attention as frames pass, one hash per row.
- **After:** settled on a clean match, or focused on the first divergence.
- **Peak and ending:** the peak is the first divergence or the clean end hash; the ending is a manifest that was verified, not assumed.

## Juice and feedback moments

- **Hash matches** (level 1): the chip settles on one value and stops; reduced motion: instant; sound: none.
- **Divergence found** (level 2): the frame row holds with both hashes; reduced motion: static; sound: one low note, opt-in.
- **Manifest verified** (level 3, milestone): the seal stamps the run reference; reduced motion: static seal; sound: quiet completion, opt-in.

## Open questions

- How many frames before the timeline needs a summary layer or a jump-to-divergence control?
- Should students see hashes at all, or only "matches" and "differs" with hashes one layer down?
- What is the clearest wording for hash-valid but domain-invalid - "the numbers agree, the farm is not valid"?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The hash shown before and after an action is the canonical hash and says so.
- [ ] A replay reproduces every frame or names the first divergence with both hashes.
- [ ] Manifest verification shows the sealed and recorded hashes before the verdict.
- [ ] A hash-valid but domain-invalid state is flagged on its own line.
- [ ] An unavailable check says "unavailable", never "verified".
- [ ] The replay never shows intermediate hashes for one action.
- [ ] One click opens the first divergent frame.
- [ ] A re-run of the same seed shows side A, side B and the first difference.
- [ ] A test would fail if the facade hash and the canonical hash disagreed.

## Core dependencies (out of scope)

- Canonical hashing (`core/canonical.ts:56`), the snapshot timeline and manifest verification (`run-manifest.ts:77-135`) are engine authority; the UI displays hashes and verdicts.
- Domain validity is engine-owned (`assertStateInvariants`); the gap card shows its result without re-running invariants.
- A stored rerun artifact needs a runner/CLI change; the dashboard cannot invent one.
- If a hash or a frame is not published, the view keeps an honest unavailable state.
