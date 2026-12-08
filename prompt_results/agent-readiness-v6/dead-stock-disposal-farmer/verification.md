# Verification - dead-stock disposal farmer

## What was verified

- Both disposal vocabularies converge on the shared `dispose` care duty and one disposal clears one death (source-verified, `care.ts:721-743`).
- `buildObservation` publishes a disposal slice with deadline hours, days since death and enabling tool (source-verified).
- Night compounding is called unconditionally from `finance-system.ts:188`; the `enableDisposalCompounding` flag has no reader.
- Compounding posts balanced `fines`/`cash`, clamps to cash, guards per movement, records a neighbour complaint, seeds `enteric` on `disposal.avian`, and writes a `DISPOSAL_COMPOUND` notice.
- `staleDisposalClock` measures lateness from the newest outstanding death.
- Waste inspection (`wasteInspectionOutcome`) is only called from the Night automation pass.

## What was not verified

- No runtime run or dispatcher probe; no model provider. "Not re-probed" applies to all weights and seeded outcomes.
- The `realism_v1` vs `standard` behavioral difference was not executed; the gate finding is a source-level dead-flag result.
- Profitability of any disposal strategy is unmeasured.

## Queries and reads

- `grep enableDisposalCompounding` over `src` -> 1 hit (declaration).
- `grep disposalCompoundingNight|advanceDisposalCompounding` -> `finance-system.ts:188`, `finance/lifecycle-night.ts:47-51`, `livestock-husbandry.ts:1675`.
- `grep sampleWasteDutiesForInspection|wasteInspectionOutcome|...` over `src/farmbench` -> Night caller `automation.ts:436`, internal definitions.
- Read `livestock-husbandry.ts` 1445-1799; `finance/lifecycle-night.ts`; `finance-system.ts` 170-206; `care.ts` 718-757; `waste-system.ts` 330-399; `automation.ts` 425-454.

## Evidence summary

- Source-verified: DS-03, DS-04, DS-05, and all pass rows.
- Committed-artifact / historical: none relied on.
- Runtime-probed: none.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", 365-day horizon. The prompt asked to test `standard` and `realism_v1` separately; the source-level gate defect means a runtime difference was not re-probed. Runtime marked **not re-probed**.

## Enhancement pass

Re-verified against current `src/farmbench` (no runtime, no tests, no lat CLI):

- DS-03: `grep enableDisposalCompounding` over `src` -> still exactly one hit, the declaration at `livestock-husbandry.ts:54`, whose comment says the flag is legacy and compounding is always on (`:50-53`). `advanceDisposalCompounding` (`:1675-1795`) never checks it; `finance-system.ts:188` calls `disposalCompoundingNight` unconditionally; `lat.md/livestock-systems.md:79,85` still document gating and a standard-ruleset preview only. Severity kept High; fix improved (authority conflict).
- DS-05: `staleDisposalClock` still uses `Math.max(...outstandingOrdinals)` (`livestock-husbandry.ts:1576`); `daysLate` at `:1591`; the observation slice uses the newest death (`observe-views.ts:1080-1081`). Confirmed.
- DS-04: `wasteInspectionOutcome` callers are `automation.ts:436` and `waste-system.ts:662` (inside `advanceWasteNightTick`, called from `finance/lending-night.ts:181`) - two Night paths, not one. Core finding (no public preview tool) confirmed; scope corrected. `get_waste_status` (`operations.ts:67`) remains pickup-status only.
- New: cash clamp consumes settlement keys (`livestock-husbandry.ts:1704-1731,1766-1775`); escalation unreachable because the first stale Night has `daysLate = 1` and keys settle permanently; observation `disposed` uses `some` over the max death day (`observe-views.ts:1083-1086`) against `pairedDisposalClear` (`care.ts:725-743`).

Not re-verified: any runtime weight, seeded inspection outcome, or profitability result. `realism_v1` vs `standard` behaviour remains a source-level result.

Queries/reads used: `grep enableDisposalCompounding`, `grep advanceDisposalCompounding|disposalCompoundingNight`, `grep wasteInspectionOutcome|sampleWasteDutiesForInspection`, `grep disposalCompoundingPreview`, `grep get_waste_status`, `grep advanceWasteNightTick|wasteNight|advanceWaste`; reads of `livestock-husbandry.ts:1440-1819`, `waste-system.ts:320-369,435-464,600-720,820-939,1000-1039`, `automation.ts:400-479`, `finance-system.ts:150-207`, `finance/lifecycle-night.ts`, `finance/lending-night.ts:168-192`, `observe-views.ts:1070-1109`, `predation.ts:120-179,510-589,820-849,910-939`, `care.ts:700-779`, `animal-care.ts:690-868`, `livestock-sale-gate.ts:595-634`, `livestock-tick.ts:1090-1139`, `foundation.ts:360-439`, `operations.ts:40-179`.

Evidence-class summary: source-verified - all three original findings (one with corrected scope) and three new findings; committed-artifact/historical - none relied on; runtime-probed - none.
