# Stage 11 — Storage: no grain storage, residue by condition

**Verdict: Partially functional** (source-verified). No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
| --- | --- | --- |
| No grain lot, no bin, no 13–15 % target | `grain-handling.json` `cover_crop` row: all moisture / drying / safe-storage / test-weight fields null; `harvestToInventory` refuses cover_crop | source-verified |
| No rot rate / `advanceStoredCropQuality` path for cover_mix | `crop-quality.ts#advanceStoredCropQuality` only touches stored grain lots; no cover_mix lot exists | source-verified |
| Moisture / mycotoxin / bin-mixing / silo-heating helpers not applied to cover_crop | `drying.ts#safeStorageMoisture`, `#mycotoxinRiskIndex`, `#binMixingSpoilageShare`, `#siloHeatingRisk` have no cover_mix caller and no cover_mix lot | source-verified |
| Residue on surface persisted | `crop-operations.ts#applyCoverTermination`: `residueKgHa += biomassKgHa * 0.6`; zoned path adds `zonedCredit * 20` | source-verified |
| Residue decay clock | `agronomy.ts` `settleTillage.residueKgHa` per-tick residue state (through `settleFieldWeatherAndSoil`), driven by agronomy system | source-verified |
| Residue affects erosion / soil cover | `soil.ts#erosionLossKgHaPerYear(residueKgHa, coverPct)` used in `agronomy.ts` | source-verified |
| "Removed" residue fate not wired | `soil.ts#residueFateNitrogenCreditKgHa`/`#residueFateWeedSeedbankFactor` exist but no live caller passes a fate (F9) | source-verified |

## Trace

- **Engine:** `agronomy.ts` per-tick `settleFieldWeatherAndSoil` moves `residueKgHa`; no storage Night pass touches cover_mix.
- **Observation:** `get_field_status` publishes `residueKgHa`; no bin/storage read for cover_mix.
- **Persisted state:** `FieldState.residueKgHa`, `weedSeedbank`, `soil`.
- **Ledger/NAV:** residue has no book value; no storage cost.

## Gaps

- `residueFate` removed-vs-returned is advisory only (F9).
- No residue-decay-specific "wet/incorporated residue" branch for cover biomass; residue simply rides the generic tillage/settle residue pool.

**Verdict: Partially functional.** The "no grain storage" requirement is correctly satisfied; residue is modelled only as a generic surface pool and the removal branch is not wired.
