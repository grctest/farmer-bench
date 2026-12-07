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
