# Canonical replay farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/10-canonical-replay-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - canonical hashing, per-frame state hashes, a frame diff and a read-only manifest verify all exist on the Runs detail, but there is no hash chip in the game, no first-divergence compare, no re-run of a seed, and no separate "hash matches but the state is invalid" verdict.

## What the prompt asks for

- The canonical state hash before and after an action, shown as one value, not several.
- One source of truth: the facade hash is the canonical hash, not a second opinion.
- A replay that reproduces the run frame by frame and names the first divergence when it cannot.
- Manifest verification that compares the sealed artifact with the recorded hash.
- A re-run of the same seed compared byte for byte with the first run.
- Domain validity kept separate: a hash-valid but domain-invalid state is flagged as its own thing.
- A replay preview before it runs ("142 frames, end hash 9f3a").
- "Unavailable" for any unverifiable check - never "verified".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hash chip before/after an action | no | no | no | `SessionView` and `TurnResultView` carry no state hash (`protocol.ts:572-600`, `1231-1238`) |
| One canonical hash source | yes | yes | yes | `canonicalHash` is the single canonical encoder (`canonical.ts:56-65`); manifest uses it (`run-manifest.ts:62`) |
| Hash visible in evidence | partial | no | no | Frame hash badge and manifest card (`RunDetail.tsx:333-341`, `271-276`) |
| Replay reproduces frames | partial | no | no | Replay page with frames, inspect and diff (`RunDetail.tsx:284-484`; route `runs.ts:384-460`) |
| First divergence named | no | no | no | Diff lists changed sections but no divergence index (`runs.ts:147-...`; `RunDetail.tsx:446-481`) |
| Manifest verification | partial | no | no | "Verify (read-only)" in the summary (`RunDetail.tsx:177-201`; route `runs.ts:674-702`) |
| Re-run the seed and compare | no | no | no | No re-run action on the Runs list; compare is a NAV series (`CompareScreen.tsx:124-140`) |
| Domain validity separated | partial | no | no | Snapshot parse asserts invariants (`snapshot-storage.ts:322-347`); validity gates have no domain row (`validity-summary.ts:138-153`) |
| Replay preview before running | no | no | no | Inspect/diff fire immediately (`RunDetail.tsx:344-394`) |
| Unavailable shown honestly | partial | no | no | Missing hash renders `—` (`RunDetail.tsx:196-199`); no explicit "unavailable" state |
| Empty state | yes | no | no | "No frames yet." (`RunDetail.tsx:320-321`) |

Legend: yes = fully supported today; partial = some evidence or engine backing but no complete player-facing path; no = nothing in the dashboard.

## Gaps

- The canonical hash is genuinely single-sourced: `canonicalHash` uses a versioned domain prefix (`canonical.ts:56-65`), and both the run manifest (`run-manifest.ts:62`, `115-117`) and the stored snapshot digests (`snapshot-storage.ts:69-92`) use the same encoder. The dashboard just never says so.
- Snapshot reads already reject tampering: `parseSnapshotRow` recomputes the hash and throws `STATE_HASH_MISMATCH` (`snapshot-storage.ts:322-347`). A player sees only a generic error alert (`states.tsx:93-110`).
- Replay frames expose `stateHash` per frame (`replay-cursor.ts:15-23`; `runs.ts:442-448`) and the UI renders the selected frame's hash (`RunDetail.tsx:333-341`), but there is no reference hash to compare against and no automatic first-divergence search - the player must eyeball hashes.
- The frame diff (`RunDetail.tsx:359-394`) shows changed sections, not which frame first differs from a reference run. The server diff is section-summary based (`runs.ts:147-175`), not a frame-by-frame byte compare.
- Manifest verify is hidden in the Summary tab, not the Replay tab: it returns `manifest`, `archive` and `stateHash` (`VerifyRunView`, `protocol.ts:383-390`; `RunDetail.tsx:188-200`). Archive is `boolean | null` and shows `null` as `null`, not "not present".
- Domain validity is engine-owned and run on snapshot reads (`assertStateInvariants`, `snapshot-storage.ts:341-347`) and manifest verify (`run-manifest.ts:84`), but the validity summary's five rows are manifest, archive, ranking, outcome and provenance (`validity-summary.ts:141-147`) - there is no "hash matches, invariant failed" row, and `releaseReady` treats a missing verifier as not ready.
- There is no re-run action anywhere in the Runs UI; the compare screen reads two existing runs and shows a NAV/cash series plus a `sameSeed` note (`CompareView`, `protocol.ts:355-360`; `CompareScreen.tsx:124-140`), not a frame-by-frame byte compare.
- The fixed-seed probe digest machinery exists but is not wired to any surface: `buildProbeDigest`, tick hashes and terminal hash are pure helpers (`authorized-probe.ts:12-31`, `47-61`, `97-129`), with no route or component.
- The Guided Farm never sees a hash at all: no `stateHash` on `SessionView`, `TurnContext` or `TurnResultView`, so the hash chip cannot exist without a protocol addition.

## Proposed UX

- **Hash chip** in the Guided Farm header after the first action: one monospace short hash plus the word "canonical", a copy button, and a disclosure with the full value and its source ("computed from the committed state"). One value, never two competing numbers.
- **Replay page** on Runs detail, keeping the existing timeline but adding: a reference selector (this run's manifest hash), a match/mismatch word per frame row, a "Find first divergence" button, and a divergence card showing frame index, expected hash, actual hash.
- **Replay preview**: before "Inspect" or "Find divergence", a one-line strip - "Reads 142 frames; ends at 9f3a" - with a Cancel.
- **Manifest card** in the Replay tab as well as Summary: sealed hash, recorded hash, and one of Verified / Failed / Unavailable, with both hashes always shown on failure.
- **Domain gap card**: two lines, "Hash matches" and "Invariant check: pass / fail / unavailable", never merged into one badge.
- **Re-run compare**: a "Re-run this seed" button on the Runs list creates a second run and lands on a side A / side B frame table with the first divergent frame highlighted; identical runs show "same result" first, "bit-identical" second.
- **Primary flow:** act in the game -> watch the hash chip change once -> open Replay -> preview -> find first divergence -> verify the manifest -> re-run and compare.
- **Unavailable**: every check that cannot be computed shows the word "unavailable" with the reason, never a green badge.

## Data and server needs

- `stateHash` on `TurnContext` or `TurnResultView`, sourced from the committed snapshot digest (`snapshot-storage.ts:322-347`).
- A first-divergence route or response field beside the existing diff (`runs.ts:397-438`); the cursor already holds ordered frames with hashes (`replay-cursor.ts:75-102`).
- A domain-validity row in `validity-summary.ts` fed by `assertStateInvariants`; today it is only a thrown error.
- A re-run endpoint or job request that reuses a run's seed from `run_meta` (`migrations.ts:16-22`) and returns the new run ref; the seed is never shown to the player.
- Manifest fields `stateHash` and `catalogHash` are already on the wire (`protocol.ts:156-165`); the Replay tab can read them without new redaction.
- Probe digest helpers are already pure (`authorized-probe.ts:97-129`); a route would need explicit authorization semantics.

## Accessibility

- Hashes are monospace, grouped in fours and copyable; the short form is read first, the full value is one disclosure down.
- The frame table is keyboard navigable and a divergent frame is reachable from its index with Enter.
- Match, mismatch, unavailable and invalid are icon + word, never colour alone.
- Reduced motion: the timeline does not auto-scroll and the divergence card does not flash; sound is opt-in.
- Plain words - "same result" - come before "bit-identical"; the hash is secondary text, not the headline.
- The domain gap card uses two labelled rows so a screen reader reads the hash verdict and the invariant verdict separately.

## Player mental model and learnability

- **Prerequisites:** the student knows the same seed and the same actions should produce the same run.
- **Likely misconception:** "A matching hash means the farm is valid." The domain gap card separates the two checks on purpose.
- **First success:** a replay that ends on the same hash as the run, with the number of frames reproduced.
- **Teaching order:** hash chip -> replay -> manifest -> re-run compare -> domain gap.
- **Safe practice:** replay and compare are read-only; the validity probe runs on a practice state, never the live run.

## Usability risks

- **A matching hash is read as valid** - prevention: a separate invariant row with its own verdict; recovery: the gap card explains the difference.
- **A frame mismatch is read as a different run** - prevention: both hashes and the frame index shown together; recovery: open the frame and its diff.
- **A manifest is trusted without verification** - prevention: the verify action sits next to the manifest and reports its result; recovery: re-verify.
- **Trust risk: a "verified" badge with no verifier** - prevention: recorded and computed hashes shown together; recovery: report the mismatch instead of averaging it away.

## Emotional experience and pacing

- **Before:** expectant - a run should be repeatable like a recipe.
- **During:** forensic attention as frames pass and hashes line up.
- **After:** settled on a clean match, or focused on exactly one frame when it diverges.
- **Peak and ending:** the peak is the first divergence or the clean end hash; the ending is a verified manifest. Remove the vague "different" feeling by always naming the frame.

## Juice and feedback moments

- **Hash matches** (level 1): the chip settles on one value with the word "canonical"; reduced motion: instant; sound: none.
- **Divergence found** (level 2): the frame row holds with both hashes visible; reduced motion: static; sound: one low note, opt-in.
- **Manifest verified** (level 3, milestone): the seal stamps the run reference once; reduced motion: static seal; sound: quiet completion, opt-in.

## Open questions

- How many frames before the timeline needs a summary layer instead of a row per frame?
- Should students see hashes at all, or only the words "matches" and "differs"?
- What is the clearest plain-language wording for hash-valid but domain-invalid?
- Should a re-run compare ever be ranked, or is it always practice?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The hash shown before and after an action is the canonical hash.
- [ ] A replay reproduces every frame or names the first divergence.
- [ ] Manifest verification compares the sealed artifact with the recorded hash.
- [ ] A hash-valid but domain-invalid state is flagged separately.
- [ ] An unavailable check says "unavailable", never "verified".

## Core dependencies (out of scope)

- Canonical hashing, the replay timeline and manifest verification are engine authority (`canonical.ts:56-65`, `replay-cursor.ts`, `run-manifest.ts:77-134`); the UI displays hashes and verdicts.
- Domain validity is engine-owned (`snapshot-storage.ts:341-347`); the gap card shows its result without re-running the invariants.
- Re-running a seed and storing the second run belongs to the runner and the run store.
- If a hash or frame is not published, the view keeps an honest unavailable state.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The canonical hash is genuinely single-sourced: `canonicalHash` uses a versioned domain prefix (`canonical.ts:56-65`), and both the run manifest (`run-manifest.ts:62`, `115-117`) and the stored snapshot digests (`snapshot-storage.ts:69-92`) use the same encoder. The dashboard just never says so.
  - Snapshot reads already reject tampering: `parseSnapshotRow` recomputes the hash and throws `STATE_HASH_MISMATCH` (`snapshot-storage.ts:322-347`). A player sees only a generic error alert (`states.tsx:93-110`).
  - Replay frames expose `stateHash` per frame (`replay-cursor.ts:15-23`; `runs.ts:442-448`) and the UI renders the selected frame's hash (`RunDetail.tsx:333-341`), but there is no reference hash to compare against and no automatic first-divergence search - the player must eyeball hashes.
  - The frame diff (`RunDetail.tsx:359-394`) shows changed sections, not which frame first differs from a reference run. The server diff is section-summary based (`runs.ts:147-175`), not a frame-by-frame byte compare.
  - Manifest verify is hidden in the Summary tab, not the Replay tab: it returns `manifest`, `archive` and `stateHash` (`VerifyRunView`, `protocol.ts:383-390`; `RunDetail.tsx:188-200`). Archive is `boolean | null` and shows `null` as `null`, not "not present".
  - Domain validity is engine-owned and run on snapshot reads (`assertStateInvariants`, `snapshot-storage.ts:341-347`) and manifest verify (`run-manifest.ts:84`), but the validity summary's five rows are manifest, archive, ranking, outcome and provenance (`validity-summary.ts:141-147`) - there is no "hash matches, invariant failed" row, and `releaseReady` treats a missing verifier as not ready.
  - There is no re-run action anywhere in the Runs UI; the compare screen reads two existing runs and shows a NAV/cash series plus a `sameSeed` note (`CompareView`, `protocol.ts:355-360`; `CompareScreen.tsx:124-140`), not a frame-by-frame byte compare.
  - The fixed-seed probe digest machinery exists but is not wired to any surface: `buildProbeDigest`, tick hashes and terminal hash are pure helpers (`authorized-probe.ts:12-31`, `47-61`, `97-129`), with no route or component.
  - The Guided Farm never sees a hash at all: no `stateHash` on `SessionView`, `TurnContext` or `TurnResultView`, so the hash chip cannot exist without a protocol addition.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
