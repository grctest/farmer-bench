# Sale and profit — honey farmer

**Verdict: Not verifiable — no apiary-only fixed-seed reconciliation (HNY-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Reference | `scripted-year-baseline.json` | mixed driver unprofitable seeds 1–3 | committed-artifact |
| Sale channels | `sell_product` spot/auction/processor, buyer standing/capacity, caller-price rejection | all outlets live | source-verified |
| Gate parity | every outlet calls `apiarySaleBlocked`/`honeyTradeBlocked` | live | source-verified |
| Persona margin | no apiary-only band/driver | HNY-01 | source-verified |
| Invariants / NAV | `assertApiaryContracts`, `scoreFarmRun` | live generic paths | source-verified |
| Runtime probe | none | not re-probed | runtime-probed: none |

## Trace

All apiary sale outlets share withdrawal/residue gates and engine prices with one-time settlement; no fixed-seed apiary-only margin exists, and the dated reference is not persona evidence.

## How to fix

Add a seed-1 apiary-only driver with two harvest/sale cycles and positive NAV assertion.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — HNY-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`. Historical stage analysis above is retained; no runtime probe was run.
