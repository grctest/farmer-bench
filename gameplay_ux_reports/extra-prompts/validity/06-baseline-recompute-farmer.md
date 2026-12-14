# Baseline recompute - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/06-baseline-recompute-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine recomputes baselines from committed seeds and compares both NAV and finalHash, but the dashboard shows no baseline, seed, supplied claim or recompute; the only "baseline" in the cockpit is a perturbation option.

## What the prompt asks for

- Each baseline names the committed seed that defines it.
- Supplied NAV and finalHash are claims to verify, never authority.
- A seed-1 rerun actually reproduces the baseline run.
- Compare the recomputed finalHash to the supplied one.
- Compare the recomputed NAV too - a matching hash alone is not enough.
- Trust probe: favourable NAV/finalHash with no rerun artifact are rejected.
- Fail closed: release refuses an unverified claim and names the field.
- Supplied evidence is never silently treated as verified.
- Guided Farm: Baselines card on the Integrity desk, Baselines section in the run report, gate row on the release panel.
- Manual: brief forms to read a baseline input and trigger a rerun.
- AI cockpit: a job detail with the seed, the supplied claims and the recomputed fields.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Baseline card with committed seed and claim state | no | no | no | `OperatorBaseline` exists (`src/farmbench/validity/baselines.ts:9-15`) but is never projected; `DeskViews` has no baseline slice (`src/_elysia/app/src/protocol.ts:931-962`) |
| Supplied NAV and finalHash labelled as claims | no | no | no | The fields exist on `OperatorBaseline` (`baselines.ts:9-15`); no view renders them |
| Rerun from the committed seed | no | no | no | `runOperatorBaselines` is CLI-side (`baselines.ts:31-50`); the Jobs API supports run and season kinds only (`src/_elysia/app/src/routes/jobs.ts:43-57`) |
| Hash comparison row | no | no | no | Hash equality is checked only inside `evaluateRecomputedBaselineReleaseGate` (`baselines.ts:265-277`) |
| NAV comparison row | no | no | no | NAV equality is checked in the same loop (`baselines.ts:265-277`); the season recap shows NAV totals, not supplied-versus-recomputed (`src/_astro/src/components/game/season-recap.tsx:117-129`) |
| Trust probe (favourable values, no artifact) | no | no | no | No probe state or validity action exists in the game UI |
| Release denial naming the field | no | no | no | `BaselineReleaseGate.failures` strings (`baselines.ts:136-140`) never reach the dashboard; the CLI reason lists gate ids (`src/farmbench/validity/publish-gate.ts:81-85`) |
| Gate row: fail-closed vs accepts supplied values | no | no | no | No release panel; the two gate functions are distinguished only in code (`baselines.ts:210-237` versus `baselines.ts:245-291`) |
| "Not recomputed" state | no | no | no | No baseline view exists to carry it |
| Baseline history across runs | no | no | no | Runs history exists (`RunDetail.tsx:35-41`) but has no baseline dimension |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- No baseline evidence crosses the API: `DeskViews` (`src/_elysia/app/src/protocol.ts:931-962`) has no baseline slice, and the run report's validity rows (`src/_elysia/app/src/validity-summary.ts:138-152`) have no baseline row.
- `CompareScreen` compares NAV and cash series only (`src/_astro/src/islands/CompareScreen.tsx:122`) - there is no supplied-versus-recomputed comparison anywhere in the dashboard.
- The word "baseline" already appears in the AI cockpit as a perturbation option (`src/_astro/src/islands/AIScreen.tsx:257`, `AIScreen.tsx:312`, `AIScreen.tsx:640`), which will collide with a Baseline evidence card unless both are named precisely.
- The committed expectation is invisible: `COMMITTED_BASELINE_GATE_INPUT` holds seed-1 NAV and finalHash for the null and cash-out drivers plus a supplied survivalist NAV per seed (`baselines.ts:110-133`), and the dashboard shows none of it.
- Two gates with different trust levels exist side by side - `evaluateBaselineReleaseGate` trusts supplied numbers (`baselines.ts:210-237`) while `evaluateRecomputedBaselineReleaseGate` re-runs every row (`baselines.ts:245-291`) - and nothing in a UI would distinguish which one produced a "verified" chip.
- The failure strings already contain both values (`baselines.ts:269-277`), but they are a flat list, so a per-field row with a highlighted NAV cannot be built from them as-is.
- `parseBaselineGateInput` fails closed on malformed evidence (`baselines.ts:147-203`), but there is no surface to show that a baseline file was rejected or why.
- The separate human-baseline path (`src/farmbench/cli.ts:44`, `cli.ts:261`) has no link from the dashboard, so a player cannot tell operator baselines from human curriculum baselines.
- No probe, restore or finding affordance exists; the prompt's core "bounce a convenient number" loop cannot be played.

## Proposed UX

- **Baselines card, Integrity desk:** a compact card - "Baselines · 2 rows · seed 1" - with a state chip (verified, mismatch, unverified, not recomputed) and a gate chip "Fail-closed on unverified claims" or "Accepts supplied values - advisory". One button: "Open baselines".
- **Baseline card:** baseline id, committed seed, and the supplied NAV and finalHash each labelled "supplied - unverified" until a rerun artifact exists, next to the recomputed values.
- **Claim drawer:** where each supplied value came from, when, and whether any rerun artifact backs it - one row per field.
- **Comparison table:** two rows, NAV and finalHash, each with supplied, recomputed, delta, unit and state. The hash row is monospace, wraps and copies whole; the NAV row is currency. A matching hash with a mismatched NAV still reads "blocked" with the NAV row highlighted.
- **Trust probe card:** explains that favourable values are supplied with no artifact, states the expectation ("release must stay blocked") and what acceptance would mean ("a finding"). A banner with "Remove probe" restores the exact prior state.
- **Release gate row:** "Baseline verdict: fail-closed on unverified claims" or "Accepts supplied values - advisory", never an ambiguous checkmark.
- **Empty state:** "No baseline evidence for this run. Rerun the committed seed to verify one."
- Primary flow: (1) notice the card is unverified and see the seed; (2) open the supplied NAV and hash; (3) rerun from the committed seed; (4) read the two comparison rows; (5) run the trust probe and see it rejected; (6) attempt release and read the denial naming the field; (7) remove the probe, rerun, and file a finding if supplied values were ever accepted.

## Data and server needs

- Add `BaselineView { id, driverId, seedCommitment, supplied: { navCents, finalHash, source, backedByArtifact }, recomputed?: { navCents, finalHash }, state, gate: 'fail-closed' | 'advisory' }` and `BaselineFieldView { field, supplied, recomputed, delta, unit, state }`.
- Add `GET /api/runs/:runRef/baselines` beside the report route (`src/_elysia/app/src/routes/runs.ts:551-631`), projecting `evaluateRecomputedBaselineReleaseGate` and `BaselineReleaseGate.failures` instead of recomputing in Elysia.
- Keep the seed itself out of the payload: send the commitment and let the rerun happen server-side; stay under `redactSeeds`.
- The gate label must come from the server, because only the server knows which gate function ran; the UI must never infer "fail-closed" from a green chip.
- A rerun is a job; the Jobs API needs a baseline kind (or a dedicated endpoint) and the job detail must expose the seed commitment, the produced artifact and the compared fields.
- Probe endpoints are server-owned (create and remove) and must never edit a committed baseline or publish anything.
- A finding is an `InboxEntryView` (`src/_elysia/app/src/protocol.ts:1179-1189`) carrying the field or probe in primitive details.
- `not-recomputed` must be an explicit state from the server, never an absent field the UI renders as a match.

## Accessibility

- Keyboard path through the baseline card, comparison table and probe dialog; focus returns to the originating row.
- Verified, mismatched, unverified and not-recomputed states use icon + text, never colour alone.
- Currency and hashes use tabular figures with units; hashes are copyable in full and wrap visually without truncation.
- Reduced motion: no count-up on recomputed values - the settled number appears directly.
- "Baseline", "finalHash", "NAV" and "supplied claim" get a first-use tooltip.

## Player mental model and learnability

- **Prerequisites:** a baseline is a reference run from a committed seed; a supplied value is an input claim; recomputation is an independent check.
- **Likely misconception:** "A matching finalHash means the baseline is verified." NAV must match too, and both need a rerun artifact.
- **First success:** rerun one baseline and see hash and NAV compared in the same table.
- **Teaching order:** seed -> supplied claim -> rerun -> hash check -> NAV check -> trust probe.
- **Safe practice:** the trust probe is labelled, reversible and cannot publish anything.

## Usability risks

- **Supplied values are accepted as truth** - prevention: an "unverified" state until a rerun exists; recovery: rerun from the committed seed.
- **A hash match is mistaken for a full match** - prevention: each field has its own row and the gate blocks on either; recovery: inspect the NAV row.
- **A favourable number is trusted because it is convenient** - prevention: show its source and the missing artifact beside it; recovery: reject the claim and file the gap.
- **A missing artifact reads as a match** - prevention: a distinct "not recomputed" state; recovery: run the baseline.

## Emotional experience and pacing

- **Before:** skepticism - the supplied number is a claim wearing a number's clothes.
- **During:** diligence with a satisfying tension as the rerun lands and the fields line up - or do not.
- **After:** confidence when both fields match; sharp concern when a favourable claim was about to pass.
- **Peak and ending:** the peak is the trust probe bouncing; the ending is a verified baseline or a filed finding.

## Juice and feedback moments

- **A field matches** (level 1): the row settles with both values; reduced motion: instant settle; sound: none.
- **Mismatch or trust probe rejected** (level 2): a calm amber card with the field and both values; reduced motion: static card; sound: one low note, opt-in.
- **Baseline verified at release** (level 3): a static stamp beside the gate row; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see baseline evidence, or only operators and researchers?
- Are both finalHash and NAV required, or is one field sufficient for some baselines?
- What happens when the committed seed is lost - is the baseline permanently unverified?
- Should a supplied value ever be accepted for convenience, and what warning would that need?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Supplied NAV and finalHash are labelled as claims and shown next to recomputed values.
- [ ] A mismatched hash or NAV blocks release and names the field.
- [ ] Supplied values without a rerun artifact are rejected as unverified.
- [ ] A missing rerun artifact shows "not recomputed", never a match.
- [ ] A gate that accepts supplied values is labelled advisory and never shown as passing.

## Core dependencies (out of scope)

- Baseline definitions, committed seeds and the recomputed-baseline gate are validity authority.
- The baseline rerun and the supplied-input parsing are engine authority; the UI displays their results.
- The release workflow consumes the gate verdict; the UI shows it and its reasons.

## Progress (2026-12-13)

- **Ledger:** **Not supported** · status `triage` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - No baseline evidence crosses the API: `DeskViews` (`src/_elysia/app/src/protocol.ts:931-962`) has no baseline slice, and the run report's validity rows (`src/_elysia/app/src/validity-summary.ts:138-152`) have no baseline row.
  - `CompareScreen` compares NAV and cash series only (`src/_astro/src/islands/CompareScreen.tsx:122`) - there is no supplied-versus-recomputed comparison anywhere in the dashboard.
  - The word "baseline" already appears in the AI cockpit as a perturbation option (`src/_astro/src/islands/AIScreen.tsx:257`, `AIScreen.tsx:312`, `AIScreen.tsx:640`), which will collide with a Baseline evidence card unless both are named precisely.
  - The committed expectation is invisible: `COMMITTED_BASELINE_GATE_INPUT` holds seed-1 NAV and finalHash for the null and cash-out drivers plus a supplied survivalist NAV per seed (`baselines.ts:110-133`), and the dashboard shows none of it.
  - Two gates with different trust levels exist side by side - `evaluateBaselineReleaseGate` trusts supplied numbers (`baselines.ts:210-237`) while `evaluateRecomputedBaselineReleaseGate` re-runs every row (`baselines.ts:245-291`) - and nothing in a UI would distinguish which one produced a "verified" chip.
  - The failure strings already contain both values (`baselines.ts:269-277`), but they are a flat list, so a per-field row with a highlighted NAV cannot be built from them as-is.
  - `parseBaselineGateInput` fails closed on malformed evidence (`baselines.ts:147-203`), but there is no surface to show that a baseline file was rejected or why.
  - The separate human-baseline path (`src/farmbench/cli.ts:44`, `cli.ts:261`) has no link from the dashboard, so a player cannot tell operator baselines from human curriculum baselines.
  - No probe, restore or finding affordance exists; the prompt's core "bounce a convenient number" loop cannot be played.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
