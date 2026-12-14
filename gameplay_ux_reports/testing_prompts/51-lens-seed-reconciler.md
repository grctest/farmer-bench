# Lens seed reconciler - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/51-lens-seed-reconciler.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine can replay every counterfactual lens on a fixed seed and check the published artifact, but the dashboard has no lens library, claim ledger, seed selector or four-verdict replay diff; the only visible fragment is a run-level profitable flag.

## What the prompt asks for

- Each lens's recorded `profitable` flag matches a recomputed season on that seed.
- The seed selector grades only seeds the artifact marks profitable.
- Careful-versus-control deltas carry the sign the prose claims for the mechanic.
- Replayed terminal hashes match the published artifact exactly.
- The drill names which conflicting doc claim is wrong and cites the artifact entry that settles it.
- A Lens library on the Evidence desk: per-lens cards with seed, profitable flag, delta, terminal hash, a replay verb and a claim badge.
- A reconciliation panel listing conflicting claims side by side with the settling artifact entry.
- Manual counterfactual replay with artifact path, seed and lens id as inputs.
- AI job view showing each replay, recorded versus recomputed values and the claim checked.
- A preview that shows the artifact row the replay expects to reproduce.
- Four verdicts - flag, sign, hash, claim - each with its own badge.
- Amber warning when a recomputed flag disagrees; "unsupported", never "true", when a claim cites no artifact entry.
- Never hide a graded losing seed, a delta sign flip or a hash mismatch.
- Progressive unlocks: one lens and claim -> seed selector and sign -> full claim ledger with both documents.
- Analyst automation carries the same four verdicts and citation, and cannot promote prose to evidence.
- Flags and signs are icon + word + color, with a visible minus sign on negative deltas.
- Hashes are monospaced and grouped; the replay diff marks differences as text.
- The claim ledger is keyboard navigable with real links; reduced motion removes card flips; sound is opt-in.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Recorded profitable flag matches a recomputed season | no | no | partial | The engine has `lensSeedProfitable` (`scenario-library.ts:849-870`); the dashboard only shows a run's `profitable` (`RunDetail.tsx:216`; `RunsScreen.tsx:148-151`; `season-recap.ts:222-232`) with no lens context |
| Seed selector grades only profitable seeds | no | no | no | The engine retries seeds until one is profitable (`scenario-library.ts:862-868`); no selector exists, and seeds are redacted (`observation.ts:65-86`) |
| Delta sign compared with the claimed mechanic | no | no | no | The paired delta is computed (`scenario-library.ts:891-932`) and summarized (`counterfactual.ts:189-229`); nothing renders it |
| Terminal hash matches the artifact | no | no | partial | `publishLensCounterfactual` exposes `carefulHash`/`controlHash` (`scenario-library.ts:961-982`); the bench shows unrelated run and frame hashes (`RunDetail.tsx:276, 339`) |
| Doc claim reconciliation with citation | no | no | no | No document-claim model or ledger exists on any surface; `EvidenceCard` lists validity gates (`evidence-card.tsx:47-105`) |
| Lens library cards | no | no | no | No lens component exists; no "lens" match anywhere under `src/_astro/src` |
| Seed selector view | no | no | no | The seed travels only in the compare route header (`routes/runs.ts:233-264, 747-749`) and is absent from `CompareRunHeader` (`protocol.ts:338-345`) |
| Replay diff, recorded versus recomputed | no | no | no | Frame diff is section-level only (`RunDetail.tsx:455-479`); lens comparison is engine-only (`scenario-library.ts:984-1020`) |
| Four verdict badges | no | no | no | No flag/sign/hash/claim badge set exists |
| Empty state | no | no | no | No host screen exists to carry it |
| Analyst automation with the same verdicts | no | no | no | The job view shows logs and a job list (`AIScreen.tsx:930-1010`), not lens results |
| Never hide losing seed, sign flip or hash mismatch | no | no | no | Nothing surfaces these values at all |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The lens is engine-only: `LensCounterfactualResult` (`scenario-library.ts:827-848`), `runLensCounterfactual` (`:891-932`), `runLensCounterfactualSet` (`:934-945`), `publishLensCounterfactual` (`:961-982`) and `assertLensCounterfactualDelta` (`:984-1020`) have no projection, route or desk.
- Seed authority is split: the engine selects and grades by seed, while the dashboard redacts RNG seeds (`observation.ts:65-86`) and Compare reduces them to a sentence (`CompareScreen.tsx:126-132`) because `CompareRunHeader` has no seed field (`protocol.ts:338-345`).
- The visible `profitable` flag is a run outcome (`RunDetail.tsx:216`), not a lens's recorded flag; there is no artifact loader and no per-lens row.
- No document claim is modelled: no sentence, asserted number, citation or supported/contradicted state exists in the protocol or UI.
- Terminal hashes are run hashes (`RunDetail.tsx:276, 339`); lens careful/control hashes are never shown.
- A replay diff of one lens would need field-level recorded/recomputed rows; the existing diff compares whole engine state sections (`RunDetail.tsx:446-481`).
- There is no losing-seed guard, no sign badge and no unsupported-claim state.
- The automation path has no per-lens verdict, so it cannot be distinguished from new work.

## Proposed UX

- **Evidence desk** in the Farm Office gains a "Lens library" tab beside History and Integrity.
- **Lens card**: mechanic name, seed label, a `profitable` badge, the careful/control delta with its sign and unit, the terminal hash in grouped monospace, a replay state and a claim badge ("supports", "contradicts", "unsupported").
- **Replay verb** opens a confirm sheet showing the artifact row it expects to reproduce - seed, flag, delta, hash - before anything runs.
- **Replay diff** after the run: four aligned rows for flag, sign, hash and claim, each with a match/mismatch badge and the first differing field highlighted as text.
- **Claim ledger**: two conflicting sentences side by side, each with its document and asserted number, and a citation chip to the artifact entry that settles it; settling marks one sentence supported and the other wrong without editing either document.
- **Seed selector drawer**: every candidate seed with its `profitable` flag; losing seeds are disabled with the reason "marked not profitable in the artifact".
- **Primary flow**: open the lens library -> read a card and its claim -> replay under the recorded seed -> read the four verdicts -> settle the claim with a citation -> repeat until every claim has a verdict.
- **Empty state**: "No lens has been replayed yet. Load the artifact to see its recorded seeds."
- **Progressive disclosure**: the first lens shows one claim and a simple match; the seed selector and sign comparison appear after one clean replay; the full two-document ledger appears only when the student has matched all three recorded values once.
- **Finding row**: a graded losing seed, sign flip or hash mismatch is held amber with both values until acknowledged.

## Data and server needs

- A lens read route or `TurnContext` desk carrying `{ lensId, mechanic, seedLabel, profitable, metric, deltaCents, carefulHash, controlHash, pass, proxy? }` from `publishLensCounterfactual` (`scenario-library.ts:961-982`).
- Seed handling: return a stable committed seed label plus the profitable boolean, never the raw RNG seed unless the run's seed mode allows it (`redact.ts:48`; `observation.ts:65-86`).
- Structured claim rows `{ doc, section, sentence, assertedNumber, artifactEntryId? }` from a curated claims source; a claim with no entry must serialize as unsupported, not true.
- The replay verdicts as fields, not strings: reuse the comparisons in `assertLensCounterfactualDelta` (`scenario-library.ts:984-1020`) and return `{ field, recorded, recomputed, match }`.
- Profit and NAV stay engine scoring authority; the route returns them, the UI never recomputes.
- No mutating route: settling a claim writes only the drill's own progress record.
- Any value the engine does not publish renders "not reported".

## Accessibility

- Flags and signs use icon + word ("profitable", "loss") + color; a negative delta always shows its minus sign and unit.
- Hashes are monospaced and grouped in 8-character blocks with a copy control; the replay diff marks differences with a caret and a word.
- The claim ledger is a real list of links, keyboard navigable in reading order, with focus moving to the settled claim.
- Reduced motion: verdict rows appear already filled, cards never flip; sound is opt-in.
- The four verdicts are announced as text, not color, in the live region.

## Player mental model and learnability

- **Prerequisites:** a lens compares a careful run with a control run on one seed, and a delta is the difference between them.
- **Likely misconception:** "if a doc says seed 3 made money, seed 3 made money" - the correction is the artifact row plus the replay.
- **First success:** replaying one lens and matching all three recorded values exactly.
- **Teaching order:** flag -> seed selection -> delta sign -> terminal hash -> doc reconciliation.
- **Safe practice:** replays are read-only; no claim settlement edits a document or a run (`counterfactual.ts:1-8`).

## Usability risks

- **A losing seed is graded anyway** - prevention: unprofitable seeds are disabled in the selector; recovery: the artifact row shows the flag and the reason.
- **A prose number is trusted over the artifact** - prevention: every claim shows a citation or "unsupported"; recovery: open the cited artifact entry.
- **Trust risk - a hash match is assumed from a flag match** - prevention: the four verdicts are separate rows with separate badges; recovery: the replay diff shows each exact field.
- **Two documents are edited to agree** - prevention: claims are read-only and the drill forbids editing; recovery: report the wrong claim instead.

## Emotional experience and pacing

- **Before:** curiosity about which notebook is right.
- **During:** focus as each lens is replayed and verdicts accumulate.
- **After:** confidence when the artifact settles the question; concern when no entry does.
- **Peak and ending:** the peak is the first claim marked contradicted with a citation; the ending is a reconciliation list where every claim has a verdict. Remove the urge to pick a side from memory - the artifact decides.

## Juice and feedback moments

- **Lens replays** (level 1): the four verdict rows fill in one by one with their badges; reduced motion: rows appear filled; sound: none.
- **Claim settled** (level 2): the claim line gets a citation stamp and the conflicting sentence folds; reduced motion: static stamp; sound: one quiet tick, opt-in.
- **Unsupported or contradicted claim - a finding** (level 3): the claim is held amber until acknowledged; reduced motion: static held row; sound: none - this must not feel like a reward.

## Open questions

- When the artifact and the prose disagree, should the drill ever mark the artifact wrong?
- How much of the lens mechanic does a student need before the delta sign means anything?
- Should both conflicting documents be shown to every student, or only to an expert view?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each lens's recorded `profitable` flag matches a recomputed season on its seed.
- [ ] Only seeds marked profitable in the artifact are graded.
- [ ] Careful/control delta signs match the claimed mechanic.
- [ ] Replayed terminal hashes match the published artifact exactly.
- [ ] Every conflicting claim is marked supported or wrong with a cited artifact entry.

## Core dependencies (out of scope)

- The baseline artifact is the authority for recorded seeds, flags, deltas and hashes (`scenario-library.ts:961-982`); the UI reads it and never edits it.
- Profit and NAV are engine scoring authority (`scoring.ts`); the UI compares their values.
- Seed selection and evidence building are validity authority (`scenario-library.ts:849-870`; `validity/`); the UI shows what was selected.
- The document-claims corpus is editorial authority; the UI can only cite what exists.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Not supported - status: triage.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** area wave work only - proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. The partial plan still lists this report among the open items.
- **Still open:**
  - The lens is engine-only: `LensCounterfactualResult` (`scenario-library.ts:827-848`), `runLensCounterfactual` (`:891-932`), `runLensCounterfactualSet` (`:934-945`), `publishLensCounterfactual` (`:961-982`) and `assertLensCounterfactualDelta` (`:984-1020`) have no projection, route or desk.
  - Seed authority is split: the engine selects and grades by seed, while the dashboard redacts RNG seeds (`observation.ts:65-86`) and Compare reduces them to a sentence (`CompareScreen.tsx:126-132`) because `CompareRunHeader` has no seed field (`protocol.ts:338-345`).
  - The visible `profitable` flag is a run outcome (`RunDetail.tsx:216`), not a lens's recorded flag; there is no artifact loader and no per-lens row.
  - No document claim is modelled: no sentence, asserted number, citation or supported/contradicted state exists in the protocol or UI.
  - Terminal hashes are run hashes (`RunDetail.tsx:276, 339`); lens careful/control hashes are never shown.
  - A replay diff of one lens would need field-level recorded/recomputed rows; the existing diff compares whole engine state sections (`RunDetail.tsx:446-481`).
  - There is no losing-seed guard, no sign badge and no unsupported-claim state.
  - The automation path has no per-lens verdict, so it cannot be distinguished from new work.
  - **Not supported:** the partial plan's wave status still lists this report as Not supported.
- **Verification:** Wave audit 2026-12-13; spot-checked in source: the lens functions exist in `scenario-library.ts` with no projection, route or desk; `RunDetail.tsx` still shows only the run-level outcome.
