# Stage 9 - Profit, invariants and repeatability

A fixed-seed year must reconcile facility cost, hauling, fees and fines against nutrients returned, and a second season must prove mass balance and due dates persist.

**Verdict: Partial (source-level); economics not verifiable.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Mass balance persisted | Pass | source-verified | `src/farmbench/engine/manure-storage.ts:677-690`, baseline `:696` |
| Charges are once-keyed | Partial | source-verified | Spill and notice fines use once keys (`src/farmbench/engine/waste-system.ts:545`, `618`); `collect_waste` duty has no once key (`src/farmbench/tools/registry/operations.ts:225-230`)
| Rider liability is bounded | **No** | source-verified | `#pollutionLiabilityCents:902-916` subtracts the full cap on every computation; the persisted rider has no consumed/remaining field (`:919-947`) |
| Invariants validate the seam | Pass | source-verified | `src/farmbench/engine/state/invariants-waste.ts`; `#assertStateInvariants` in `src/farmbench/engine/state/invariants.ts` |
| Year-boundary durability | Pass (structural) | source-verified | Waste records and markers are persisted `FarmState`; year-indexed markers isolate seasons (`waste-system.ts:489`, `598`, `695`) |
| Second-season repeatability | Not evidenced | needs-runtime | No multi-season artifact |
| Profitability | Not evidenced | needs-runtime | Provisional duty costs; no fixed-seed run |

## Full trace

- **Public tool/action:** the full loop `collect_waste`/`contain_spill` -> Night sweep -> status.
- **Handler:** `operations.ts`, `waste-system.ts`.
- **Mutation:** waste state, riders, ledger.
- **Night caller:** `lending-night.ts:171`; automation path.
- **Observation:** `get_waste_status`, `get_spill_status`, NAV breakdown.
- **Ledger effect:** duties, fines, rider premium.
- **Source symbols:** `pollutionLiabilityCents`, `wasteNightLiabilityAccrualCents`, `computeNav`, `scoreFarmRun`.
- **Evidence class:** source-verified for structure; needs-runtime for profit.

## Analysis

State is durable and markers are year-scoped, so a second season would not corrupt identity. Profit cannot be claimed from source, and the rider defect means the liability side of the economics is not even bounded as intended.

## Stage findings

- **WD-01 (High):** the rider cap is not consumed.
- **WD-07 (Low):** profitability and repeatability are not evidenced.
