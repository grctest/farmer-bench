# Reference-year honesty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/03-reference-year-honesty-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - no surface shows a reference year, its artifact fields or a drift verdict; V5 consumes only `ticks`, `navCents` and `viable`, and the partial attestation that exists (`src/farmbench/validity/reference-sample.ts:36`) carries `gate: null`, no harvested-lot count and no recorded-versus-recomputed comparison.

## What the prompt asks for

- Name the fields that must be recomputed: finalHash, outcome, NAV, profit and harvested-lot counts.
- Re-derive the numbers from the committed seed and artifact instead of trusting the recorded summary or an assertion.
- Compare every field; a drift check that only compares `profitable` is not evidence.
- Probe the boolean by perturbing NAV, profit and lots while `profitable` stays consistent - the check must fail.
- Prove there is no profitability floor: an unprofitable reference year is valid evidence.
- Show the drift result as a release-gating status, not console prose, and keep publication in the release workflow.
- Guided Farm: a Reference year card on the Integrity desk, a Baselines section in the run report, a gate row on the release panel.
- Manual: brief validity forms to read the artifact and trigger a recompute.
- AI cockpit: a job detail with the recompute inputs, the compared fields and where the verdict goes.
- Honest states: "not recorded in artifact", neutral unprofitable evidence, no boolean-only pass, no console-only verdict.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Reference year card (last check, artifact, gate destination) | no | no | no | `IntegrityDesk` renders chain, NAV-residual, duplicate-id, collateral, insurance and futures cards only (`src/_astro/src/components/game/integrity-desk.tsx:190`); no reference card exists |
| Recorded value per artifact field | no | no | no | `ReferenceSeedSample` carries profitable, profitCents, navCents and finalHash (`src/farmbench/validity/reference-sample.ts:19-25`) but no view model or component reads it |
| Recompute attempts from the committed seed | no | no | no | `collectPartialReferenceEvidence` exists (`reference-sample.ts:104-126`) but is unrouted; `src/_astro/src/game/action-catalog.ts` has no validity verb |
| Drift compare including finalHash and lot counts | no | no | no | V5 checks only `ticks === REFERENCE_TICKS`, finite NAV and `viable` (`src/farmbench/validity/gates.ts:841-853`); the attestation has no harvested-lot field (`reference-sample.ts:36-50`) |
| Boolean-only probe | no | no | no | No probe state exists anywhere under `src/_astro/src/components/game/` |
| No-floor evidence for an unprofitable year | no | no | no | The season recap labels `profitable: false` as "Profit gate failed" (`src/_astro/src/game/season-recap.ts:227-229`), teaching the opposite of no floor |
| Gate status row (gating vs console-only) | no | no | no | No release panel; publication is CLI-only (`src/farmbench/cli.ts:273`, `src/farmbench/validity/publish-gate.ts:47`) |
| Any recorded-versus-derived comparison | partial | no | no | NAV residual compares reported assets - liabilities to reported NAV (`src/_astro/src/game/integrity-plan.ts:154-183`); it is not a recompute |
| Copy a field diff | no | no | no | Only "Copy id" exists (`integrity-desk.tsx:600-610`) |
| File a finding | no | no | no | No finding workflow in the dashboard |
| Empty state | no | no | no | No component can render a reference-year state |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- No reference-year data crosses the API: `DeskViews` (`src/_elysia/app/src/protocol.ts:931-962`) has no validity, reference or baseline slice, and `TurnContext.desks` (`protocol.ts:1211`) is the only Farm Office projection.
- `ReferencePolicyEvidence` is too thin for the prompt's field table: it is only `ticks`, `navCents`, `viable` (`gates.ts:138-142`), so the gate cannot show a hash, a profit, an outcome or lot counts even in the CLI report.
- The attestation is explicitly partial and ungated: `coverage: 'partial'`, `complete: false`, `ranked: false`, `gate: null` (`reference-sample.ts:41-43`), and `generatedAtCallerSupplied` records that its timestamp may come from the caller (`reference-sample.ts:153`).
- The run report's validity rows are the only evidence surface, and `buildValiditySummary` emits manifest, archive, ranking, outcome and provenance only (`src/_elysia/app/src/validity-summary.ts:138-152`) - no reference row.
- The Season recap frames profitability as a gate ("Profit gate passed/failed", `season-recap.ts:227-229`), so an unprofitable reference year already reads as a failure in the one place a player sees a score.
- The closest visual precedent is the NAV residual card (`integrity-desk.tsx:278-314`): assets, liabilities, reported NAV, a derived residual and a pass/fail badge. It reconciles one reported identity; it does not re-derive a run from a seed.
- No probe, restore or finding affordance exists: `src/_astro/src/components/game/office-dialog.tsx:53-189` lists the office tabs and none is validity, and no component holds test-probe state.
- The AI cockpit shows raw job logs and a transcript of tool names and error codes (`src/_astro/src/islands/RunDetail.tsx:606-623`) but no recompute job detail; there is no job kind for a reference-year rerun.
- Gate names live server-side only: `GATE_NAMES` names V5 "Farm feasibility" (`gates.ts:270`) and nothing renders it.

## Proposed UX

- **Reference year card, top of the Integrity desk:** one compact card - "Reference year · seed 1" - with a state chip (checked, not checked, drift, unprofitable - valid), last-checked time, artifact id and a gate chip that reads "Gating at release" or "Console output only - does not gate". Two buttons: "Open evidence" and "Recompute". The card earns its place because it is the only place a player can see whether the year's summary was ever re-derived.
- **Field drawer:** one row per field - finalHash, outcome, NAV, profit, harvested lots - with Recorded, Recomputed, Delta, Unit and State (match, drift, not recorded). The hash spans the full width in monospace, wraps visually and copies in full; lots are integers with a "lots" unit; NAV and profit are currency. A footer says "5 of 5 recorded fields compared" and shows the profitability boolean separately as "profitable - shown, not compared".
- **Recompute panel:** committed seed shown as a commitment (the seed itself stays with the operator), artifact id, attempts run, and a one-line provenance note per number: "derived by re-running the committed year", never "read from artifact".
- **Two labelled probes, one card each:** the boolean-only probe states "NAV, profit and lots perturbed; `profitable` held; expect the check to FAIL" and the no-floor probe states "unprofitable reference year; expect NOT rejected". Each shows its expectation, its result and a "File finding" button when the result is wrong. A persistent probe banner offers "Restore", and the committed artifact is never edited.
- **Gate row:** never a bare checkmark - "Reference-year verdict: gating at release" or "Reference-year verdict: console output only - does not gate", with a link to the release panel.
- **Empty state:** "No reference-year artifact for this run. Generate one from the committed seed to begin."
- Primary flow: (1) the player notices the card says "not checked"; (2) opens the field table and sees recorded values; (3) presses Recompute and watches the recomputed column fill; (4) compares field by field, hash and lots included; (5) runs the boolean-only probe and sees the check fail as expected; (6) runs the no-floor probe on an unprofitable year and sees it accepted; (7) reads the gate chip, then accepts the evidence or files a finding.

## Data and server needs

- Extend `ReferencePolicyEvidence` (`gates.ts:138`) or add a sibling `ReferenceYearEvidence` with: artifactId, seed commitment, attempts run, per-field `{ field, recorded, recomputed, delta, unit, state }`, harvestedLotCount, `booleanProbe: { ran, passedAsExpected }`, `noFloorProbe: { unprofitable, rejected }`, and `gate: 'gating' | 'console-only'`.
- Add `GET /api/runs/:runRef/reference-year` next to the report route (`src/_elysia/app/src/routes/runs.ts:551-631`) and a probe endpoint that runs on a copy; never accept a client-supplied recorded or recomputed value.
- Add protocol types `ReferenceYearView`, `ReferenceFieldView` and `ReferenceProbeView`, and an optional `referenceYear?:` field on `RunReportView` (`protocol.ts:262-268`).
- Keep seed material out of the response: show the commitment and hashes, stay under `redactSeeds`.
- Probe state is server-owned so a reload cannot leave a phantom probe, and a restore returns the exact prior state.
- Represent a finding as an `InboxEntryView` (`protocol.ts:1179-1189`) with a stable tool name, code and primitive details (field or probe).
- The gate chip must come from `PublicationGateResult` (`publish-gate.ts:28-43`), not be inferred in Astro; `ReferencePolicyEvidence` stays the validity authority (`evidence.ts:84`).
- Render `partial_reference_attestation` with its partial label and `gate: null` as "not gating", never as a checkmark.

## Accessibility

- Keyboard path: Integrity tab -> Reference year card -> field table (arrow keys, Home/End) -> probe dialog -> Escape returns focus to the originating field.
- Match, drift and not-recorded states use icon plus text, never colour alone; a diff always shows both values, not an arrow.
- Currency, lot counts and hashes use tabular figures with units; the hash row wraps but the copy button copies it whole.
- Reduced motion: no count-up on recomputed values - the settled numbers appear directly.
- "Reference year", "drift", "floor" and "boolean" get a first-use tooltip in 8th-grade language.

## Player mental model and learnability

- **Prerequisites:** a reference year is a committed season; an artifact records its outcome; drift means the recorded and recomputed values disagree.
- **Likely misconception:** "`profitable: true` means the reference year is valid." A boolean is not evidence, every numeric field must be compared, and a year can be valid without a profit.
- **First success:** recompute one artifact and see NAV, profit and lot counts match field by field.
- **Teaching order:** artifact -> fields -> recompute -> drift -> boolean-only probe -> no-floor probe.
- **Safe practice:** both probes are labelled tests on a copy, and the committed artifact cannot be edited from this surface.

## Usability risks

- **A boolean-only check passes while the numbers drift** - prevention: the field table lists every comparison and "only boolean compared" is a visible failure state; recovery: file a finding.
- **A console-only verdict is mistaken for a gate** - prevention: the gate chip says "gating" or "console output only"; recovery: open the release workflow and file the gap.
- **A missing field is read as zero** - prevention: a distinct "not recorded in artifact" state with the reason; recovery: regenerate from the committed seed.
- **An unprofitable year is treated as a failure** - prevention: the no-floor notice sits beside the result and the recap wording is neutral for reference evidence; recovery: continue - the evidence is valid.

## Emotional experience and pacing

- **Before:** skepticism - the recorded summary is a claim until it is re-derived.
- **During:** diligence with a puzzle-like pull as each field reconciles or diverges.
- **After:** confidence when all fields match; sharp, specific concern when one drifts.
- **Peak and ending:** the peak is catching a numeric drift the boolean hid; the ending is a settled gate status or a filed finding.

## Juice and feedback moments

- **A field matches** (level 1): the row settles with both values and a small tick; reduced motion: static tick; sound: none.
- **Drift found** (level 2): a calm amber row with the delta and both values; reduced motion: static row; sound: one low note, opt-in.
- **Reference year accepted at release** (level 3): a static stamp beside the gate row; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see reference-year evidence, or only operators and researchers?
- Which fields are sufficient for a human to trust a recompute - is finalHash meaningful without the full artifact?
- Should a console-only verdict block release until it is wired into the gate, or is a visible warning enough?
- How should "no profitability floor" be phrased so it reads as honesty rather than indifference?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field table compares finalHash, outcome, NAV, profit and harvested-lot counts, each with recorded and recomputed values.
- [ ] A boolean-only mismatch probe fails the check, or its passing result is surfaced as a finding.
- [ ] An unprofitable reference year is shown as valid evidence, with no profitability floor.
- [ ] The drift verdict's gate status - gating or console-only - is visible on the release panel.
- [ ] A missing artifact field shows "not recorded", never zero or an inferred value.

## Core dependencies (out of scope)

- Reference-year generation, artifact reading, attempt recomputation and drift checking are script and engine authority.
- `ReferencePolicyEvidence` gates release decisions in the validity gates; the UI displays the verdict rather than recomputing it.
- The release workflow owns publication; the reference-year check is an evidence path, not a publish tool.

## Progress (2026-12-13)

- **Ledger:** **Not supported** · status `triage` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - No reference-year data crosses the API: `DeskViews` (`src/_elysia/app/src/protocol.ts:931-962`) has no validity, reference or baseline slice, and `TurnContext.desks` (`protocol.ts:1211`) is the only Farm Office projection.
  - `ReferencePolicyEvidence` is too thin for the prompt's field table: it is only `ticks`, `navCents`, `viable` (`gates.ts:138-142`), so the gate cannot show a hash, a profit, an outcome or lot counts even in the CLI report.
  - The attestation is explicitly partial and ungated: `coverage: 'partial'`, `complete: false`, `ranked: false`, `gate: null` (`reference-sample.ts:41-43`), and `generatedAtCallerSupplied` records that its timestamp may come from the caller (`reference-sample.ts:153`).
  - The run report's validity rows are the only evidence surface, and `buildValiditySummary` emits manifest, archive, ranking, outcome and provenance only (`src/_elysia/app/src/validity-summary.ts:138-152`) - no reference row.
  - The Season recap frames profitability as a gate ("Profit gate passed/failed", `season-recap.ts:227-229`), so an unprofitable reference year already reads as a failure in the one place a player sees a score.
  - The closest visual precedent is the NAV residual card (`integrity-desk.tsx:278-314`): assets, liabilities, reported NAV, a derived residual and a pass/fail badge. It reconciles one reported identity; it does not re-derive a run from a seed.
  - No probe, restore or finding affordance exists: `src/_astro/src/components/game/office-dialog.tsx:53-189` lists the office tabs and none is validity, and no component holds test-probe state.
  - The AI cockpit shows raw job logs and a transcript of tool names and error codes (`src/_astro/src/islands/RunDetail.tsx:606-623`) but no recompute job detail; there is no job kind for a reference-year rerun.
  - Gate names live server-side only: `GATE_NAMES` names V5 "Farm feasibility" (`gates.ts:270`) and nothing renders it.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
