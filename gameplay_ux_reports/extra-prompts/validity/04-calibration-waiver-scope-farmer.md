# Calibration-waiver scope - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/04-calibration-waiver-scope-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the scope check now fails closed (a review missing sourceVersion, bounds or expiry never waives, the observed value must be non-null and inside the inclusive range, and expiry is judged against the caller's asOf), but the dashboard still has no calibration band table, waiver drawer, probe, acceptance summary, gate row or advisory label, so none of the player-facing loop can be played.

## What the prompt asks for

- See every calibration band with its observed value, valid range and unit from a seed-1 run.
- See every claim: which out-of-range bands are kept green, and by which review.
- Check scope across three dimensions: the band's range, the run's sourceVersion and the review's own expiry.
- Probe the three failures - out-of-range review, wrong-sourceVersion review, expired review - and none may keep a band green.
- Fail closed: acceptance rejects any improperly waived band and names it.
- Label an advisory review as advisory, never show it as a pass.
- Keep probes reversible and every rejection readable.
- Guided Farm: a Calibration card on the Integrity desk, a Calibration section in the run report, a calibration gate row on the release panel.
- Manual: brief forms to inspect a band and a review; AI cockpit: a job detail listing bands evaluated and reviews consulted.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Calibration card on the Integrity desk | no | no | no | `IntegrityDesk` renders chain search, NAV residual, duplicate ids, collateral, insurance, futures, selected record and quick actions only (`integrity-desk.tsx:190`, headings at `:278`, `:318`, `:337`, `:423`, `:508`) |
| Band table: observed, range, unit, state, review id | no | no | no | `CalibrationBandResult` carries those fields (`calibration.ts:274-288`) but `DeskViews` has no calibration member (`protocol.ts:974-1020`) |
| Waiver drawer: covered range, sourceVersion, issued/expiry, reason | no | no | no | `CalibrationDeviationReview` holds them (`calibration.ts:1478-1494`); nothing renders it |
| Per-dimension scope rows (match / mismatch / not recorded) | no | no | no | `deviationReviewFor` returns a review or null with no dimension breakdown (`calibration.ts:1589-1616`) |
| Expiry prominence ("expired N days ago") | no | no | no | `expiresOn` is compared only inside `deviationReviewFor` (`calibration.ts:1610-1612`); no view shows days remaining |
| Probe wrong range, wrong version, expired | no | no | no | No probe state, action or route exists in the game UI |
| Acceptance gate rejects and names the band | no | no | no | `calibrationAcceptanceGate` returns named blockers (`calibration.ts:1442-1444`) but only the CLI report consumes it (`scripts/calibration-report.ts:1310`) |
| Enforced vs advisory gate row | no | no | no | No release panel exists; gate status is `pass`/`documented`/`blocked` with no advisory state (`calibration.ts:1456-1466`) |
| Honest "not recorded - cannot be validated" | no | no | no | The core now fails closed (`calibration.ts:1598-1612`, `recompute.test.ts:109-153`) but no row renders the reason |
| Empty state for a run with no calibration evidence | no | no | no | No calibration component exists to render one |
| AI job detail: bands evaluated, reviews consulted | no | no | no | `RunDetail` shows only `EvidenceCard`'s five-row validity summary (`RunDetail.tsx:595`, `validity-summary.ts:141-147`) |
| File a finding and inspect the result | no | no | no | `InboxEntryView` exists (`protocol.ts:1370-1380`) but no calibration finding is emitted |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- No calibration evidence reaches the client: `DeskViews` has no calibration slice (`protocol.ts:974-1020`), `TurnContext` carries only farm-state projections (`protocol.ts:1543-1574`), and `RunReportView.validity` is a five-row artifact summary (`protocol.ts:256-268`, `validity-summary.ts:141-147`).
- `EvidenceCard` renders only manifest, archive, ranking, outcome and provenance rows (`evidence-card.tsx:87-124`, meanings at `:57-63`); there is no calibration row, band table or waiver chip anywhere in the Report panel.
- There is no release panel in the dashboard at all, so the prompt's gate status row ("Enforced at release" / "Advisory - does not gate") has no host surface; the publication gate is CLI-only (`publish-gate.ts:47-80`).
- `deviationReviewFor` returns only the matching review or null (`calibration.ts:1589-1616`): the UI cannot show which of range, sourceVersion or expiry matched, mismatched or was not recorded without re-deriving the logic in the client.
- `calibrationEvidence` metrics carry only `id`, `withinBand`, `waived` and an optional decision (`calibration.ts:1663-1675`); they do not carry the review id, so "which review kept this band green" cannot be displayed from the current projection.
- The sourceVersion check compares against the module constant `CALIBRATION_REVIEW_SOURCE_VERSION` (`calibration.ts:1578`, check at `:1598`), not the run's version; no run-level sourceVersion field exists in the app contract (the only `sourceVersion` occurrences are in `calibration.ts:1486-1598`).
- Expiry now follows `asOf`, but the default is the current UTC date (`calibrationReviewAsOf`, `calibration.ts:1406-1408`, applied at `:1417`, `:1592`, `:1649`) and the frozen constant remains for deterministic callers (`calibration.ts:1576`); the CLI report passes neither a date nor a review set change (`scripts/calibration-report.ts:1310-1314`), so its verdict can change with the wall clock.
- The acceptance gate names the band but not the review or the failed dimension: blockers read `"<band>: unreviewed out-of-band deviation"` (`calibration.ts:1442-1444`), and missing evidence reads `"<band>: missing observation"` or `"<band>: unit mismatch"` (`calibration.ts:1421-1425`).
- Advisory is not represented in the core at all: the gate returns `ok` with status `pass` or `documented` and never an advisory state (`calibration.ts:1456-1466`), while V8 treats a waived metric as passing with a parenthetical note (`gates.ts:906-927`).
- The acceptance blocker registry is attached to the gate result (`calibration.ts:1433-1434`, `:1464-1465`) and surfaced by the publication gate (`publish-gate.ts:95`, `:118-121`), but `allowed` never consults it (`publish-gate.ts:76-80`); a UI could show the rows but not claim they gate.
- No probe, restore or finding affordance exists, so "attach a bad review and watch the green fall off" cannot be played, and no screen can show a labelled test review.
- "Calibration" already means machine maintenance in the equipment desk (`equipment-desk.tsx:1221-1252`) and sensor accuracy hints in the Information desk (`info-desk.tsx:48`), so a validity calibration card needs a distinct name and a glossary entry.

## Proposed UX

- **Calibration card, Integrity desk:** "Calibration · 42 bands · 5 waived · 3 out of range" with a state chip (pass, documented, blocked) and a gate chip "Enforced at release" or "Advisory - does not gate". One button: "Open bands".
- **Band table:** filter chips (In range, Out of range, Waived, Rejected, Missing observation) with a sticky "Showing 6 of 42 - total 42" line so a filter never hides the total. Each row: band id, metric, observed value with unit, range as two numbers, state icon + word, and the review id keeping it green if any.
- **Waiver drawer:** review id, the range it covers, its sourceVersion beside the run's sourceVersion, issued and expiry dates, the reason, and three scope rows - Range, Source version, Expiry - each marked match, mismatch or not recorded, each icon + text. Expiry reads "expires in 48 days" or "expired 12 days ago".
- **Probe card:** choose one failure kind (wrong range, wrong version, expired); the card states "the band must stop passing" and "if it still passes, that is a finding". The probe review is marked as a test on one band, and a "Remove probe" banner restores the exact prior state.
- **Acceptance summary:** "4 bands out of range, 2 properly waived, 1 improperly waived - acceptance rejected", with the rejected band linked to its row; no count-up.
- **Gate row:** "Calibration acceptance: enforced at release" or "Advisory - does not gate", never an ambiguous checkmark.
- **Empty state:** "No calibration evidence for this run. Finish a seed-1 season to evaluate the bands."
- **Primary flow:** (1) notice the card's waived and out-of-range counts; (2) open a band and read observed, range and unit; (3) inspect the review that claims to cover it; (4) read the three scope rows and the expiry; (5) attach one probe failure and see the band stop passing; (6) run acceptance and read the named rejection; (7) remove the probe, re-run acceptance, and file a finding if a bad waiver was ever accepted.

## Data and server needs

- Add `CalibrationBandView` and `CalibrationReviewView` with observed value, unit, min/max, state, review id, and per-dimension scope states (`match` / `mismatch` / `not-recorded`); add an optional `calibration?:` field to `RunReportView` (`protocol.ts:262-268`) or a `validity` slice in `DeskViews` (`protocol.ts:974-1020`).
- Add `GET /api/runs/:runRef/calibration` beside the report route (`routes/runs.ts:551-631`), projecting `calibrationEvidence`, `calibrationAcceptanceGate` and `deviationReviewFor` results rather than re-evaluating in Elysia.
- The payload must state its `asOf` date and the run's `sourceVersion` explicitly, so a scope row can compare review versus run instead of review versus a module constant.
- Missing review metadata must map to a `not-recorded` scope state that never waives; the core now does this (`calibration.ts:1598-1612`), so the projection only has to preserve the distinction.
- Probe endpoints are server-owned (create and remove) so a reload cannot leave a phantom probe, and a probe can never edit committed evidence or a real review.
- A finding is an `InboxEntryView` (`protocol.ts:1370-1380`) with the band or review id in primitive details.
- Gate status must come from the acceptance gate's result, and an advisory waiver must be labelled by the server, not inferred in the component.

## Accessibility

- Keyboard path: Integrity tab -> Calibration card -> band table (arrow keys, Home/End) -> waiver drawer -> probe dialog; Escape returns focus to the originating band.
- In-range, out-of-range, waived, expired and rejected states use icon + text, never colour alone.
- Values, ranges and dates are tabular with units; a range is always written as two numbers, never a glyph.
- Reduced motion: no count-up on the acceptance summary - final counts appear directly.
- "Band", "deviation review", "sourceVersion" and "waiver" get a first-use tooltip.

## Player mental model and learnability

- **Prerequisites:** a calibration band is a numeric range for a metric; a value outside it fails; a deviation review is a scoped exception, not a permanent green.
- **Likely misconception:** "A review is attached, so the band is waived." The review only counts while its range, sourceVersion and expiry all match.
- **First success:** open one out-of-range band and see exactly which scope dimension its review fails.
- **Teaching order:** band -> observed versus range -> review -> scope dimensions -> expiry -> acceptance.
- **Safe practice:** probe reviews are labelled, attached to one band, and removable in one action.

## Usability risks

- **A review for a different range keeps the band green** - prevention: each scope dimension is its own match row; recovery: remove or replace the review.
- **An expired review is overlooked** - prevention: expiry is prominent and the state reads "expired"; recovery: the band returns to failing.
- **The aggregate hides an improperly waived band** - prevention: the summary expands to band rows; recovery: the rejection names the band and the dimension.
- **An advisory waiver is read as enforced** - prevention: the gate chip says "advisory"; recovery: file a finding.

## Emotional experience and pacing

- **Before:** skepticism - a waived band is a promise, not a proof.
- **During:** diligence with a detective-like pull as each scope dimension turns out to match or not.
- **After:** confidence when every waiver is in scope; focused concern when one is not.
- **Peak and ending:** the peak is catching an expired review that was keeping a band green; the ending is a clean acceptance or a filed finding.

## Juice and feedback moments

- **A band evaluates in range** (level 1): the row settles with its value and range; reduced motion: instant settle; sound: none.
- **A bad waiver is rejected** (level 2): a calm amber card naming the band and the failed dimension; reduced motion: static card; sound: one low note, opt-in.
- **Calibration accepted at release** (level 3): a static stamp beside the gate row; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students ever see calibration bands and reviews, or is this operator-only?
- Who is allowed to issue a deviation review, and should that authority be visible on the review?
- How long may a review last before it must be renewed?
- Should an expired review be auto-removed, or kept visible as history?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every band shows its observed value, range and unit from the run.
- [ ] A review's range, sourceVersion and expiry are each checked and shown as match, mismatch or not recorded.
- [ ] An expired, out-of-range or wrong-sourceVersion review cannot keep a band green.
- [ ] The acceptance gate rejects an improperly waived band and names it.
- [ ] An advisory waiver is labelled and never counted as passing.
- [ ] Missing scope metadata shows an honest "cannot be validated" state rather than a default pass.

## Core dependencies (out of scope)

- The calibration bands, their ranges, band evaluation and deviation reviews are validity authority.
- Scope enforcement for a review - range, sourceVersion, expiry, and fail-closed handling of missing metadata - lives in the calibration module; the UI displays the result.
- The release gate consumes the acceptance decision; the UI shows the verdict and its reasons.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - No calibration evidence reaches the client: `DeskViews` has no calibration slice (`protocol.ts:974-1020`), `TurnContext` carries only farm-state projections (`protocol.ts:1543-1574`), and `RunReportView.validity` is a five-row artifact summary (`protocol.ts:256-268`, `validity-summary.ts:141-147`).
  - `EvidenceCard` renders only manifest, archive, ranking, outcome and provenance rows (`evidence-card.tsx:87-124`, meanings at `:57-63`); there is no calibration row, band table or waiver chip anywhere in the Report panel.
  - There is no release panel in the dashboard at all, so the prompt's gate status row ("Enforced at release" / "Advisory - does not gate") has no host surface; the publication gate is CLI-only (`publish-gate.ts:47-80`).
  - `deviationReviewFor` returns only the matching review or null (`calibration.ts:1589-1616`): the UI cannot show which of range, sourceVersion or expiry matched, mismatched or was not recorded without re-deriving the logic in the client.
  - `calibrationEvidence` metrics carry only `id`, `withinBand`, `waived` and an optional decision (`calibration.ts:1663-1675`); they do not carry the review id, so "which review kept this band green" cannot be displayed from the current projection.
  - The sourceVersion check compares against the module constant `CALIBRATION_REVIEW_SOURCE_VERSION` (`calibration.ts:1578`, check at `:1598`), not the run's version; no run-level sourceVersion field exists in the app contract (the only `sourceVersion` occurrences are in `calibration.ts:1486-1598`).
  - Expiry now follows `asOf`, but the default is the current UTC date (`calibrationReviewAsOf`, `calibration.ts:1406-1408`, applied at `:1417`, `:1592`, `:1649`) and the frozen constant remains for deterministic callers (`calibration.ts:1576`); the CLI report passes neither a date nor a review set change (`scripts/calibration-report.ts:1310-1314`), so its verdict can change with the wall clock.
  - The acceptance gate names the band but not the review or the failed dimension: blockers read `"<band>: unreviewed out-of-band deviation"` (`calibration.ts:1442-1444`), and missing evidence reads `"<band>: missing observation"` or `"<band>: unit mismatch"` (`calibration.ts:1421-1425`).
  - Advisory is not represented in the core at all: the gate returns `ok` with status `pass` or `documented` and never an advisory state (`calibration.ts:1456-1466`), while V8 treats a waived metric as passing with a parenthetical note (`gates.ts:906-927`).
  - The acceptance blocker registry is attached to the gate result (`calibration.ts:1433-1434`, `:1464-1465`) and surfaced by the publication gate (`publish-gate.ts:95`, `:118-121`), but `allowed` never consults it (`publish-gate.ts:76-80`); a UI could show the rows but not claim they gate.
  - No probe, restore or finding affordance exists, so "attach a bad review and watch the green fall off" cannot be played, and no screen can show a labelled test review.
  - "Calibration" already means machine maintenance in the equipment desk (`equipment-desk.tsx:1221-1252`) and sensor accuracy hints in the Information desk (`info-desk.tsx:48`), so a validity calibration card needs a distinct name and a glossary entry.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
