# Stage 5 — Health and biosecurity

**Verdict: Partially functional.**

Evidence class: `source-verified` only.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=treat` and `action=requeen`; `get_bee_treatment_guard` reports mite load, supers, withdrawal and condemnation; `get_apiary_quality` reports mite dynamics | `apiary.ts`, `registry-livestock-bees.ts`, `tools/livestock/bees.ts` | source-verified |
| Reachable | Treat needs a live colony, a `mite-treatment` lot, no active treatment/withdrawal, and no standing honey unless `force:true`; requeen needs a live **queenless** colony and a `requeening` lot | `manageBeesTreat`, `manageBeesRequeue` | source-verified |
| Executed | Tick advances mites: `daily_mite_growth` × `varroaGrowthFactor` (season shape peaked at day 190 × thermal) × `MITE_SEASONAL_GAIN` (26), feeding health feedback; active treatment multiplies growth by `varroaTreatmentGrowthFactor` (0 within the 42-day window) | `engine/bees.ts#createApiarySystem`, `apiary-quality.ts#varroaGrowthFactor` | source-verified |
| Executed | Health: +1/tick at/below mite threshold, −0.5/tick above `MITE_HEALTH_DEBIT_THRESHOLD` (0.5); baseline mortality `daily_mortality_rate` (0.0005)/4; queenless loss 7.5%/week | `engine/bees.ts#updateColony` | source-verified |
| Executed | Queen failure: annual 0.175 converted to a per-checkpoint probability at days 30/120/240 (morning) via a seeded uniform | `engine/bees.ts#createApiarySystem` | source-verified |
| Executed | Treat sets immediate knockdown (1 − 0.83), treatment clock 42 days, withdrawal `(42 + 14) * 4` ticks (56 days), cumulative knockdown 0.92 at completion; `force` condemns supers (honey zeroed, residue flag, standing hit, losses ledger) | `manageBeesTreat`, `createApiarySystem` | source-verified |
| Executed | Requeen sets `queenStatus: 'recovering'`, `requeenUntilTick = tick + 25*4`, population recovery cap = 20000; tick flips to queenright at the deadline | `manageBeesRequeue`, `createApiarySystem` | source-verified |
| Gateway | Withdrawal blocks honey sale via `apiarySaleBlocked` (called from every honey outlet: `sell_product`, apiary sell/trade, contract settlement); residue block via `honeyResidueViolationActive` | `engine/food-safety.ts#apiarySaleBlocked`, `registry-livestock-sales.ts` | source-verified |
| Effective | Treatment + withdrawal persist on `state.apiary[]`; `honeyWithdrawalUntilTick`, `miteTreatment`, `chemicalResidueViolation` are durable and read by the sale gate | `invariants-livestock.ts#assertLivestock` | source-verified |
| Observable | `apiaryAlerts` raises mite/withdrawal/queen alerts; `get_bee_treatment_guard` and `get_apiary_quality` disclose withdrawal countdown and failure | `engine/bees.ts#apiaryAlerts` | source-verified |
| Settled | Treat posts chemical/inventory; force condemnation posts losses/inventory and standing hit; requeen posts veterinary/inventory | `manageBeesTreat`, `manageBeesRequeue` | source-verified |
| Caller cannot self-report | No handler reads caller `miteLevel`/`queenStatus`/`healthPct`; the permissive `manage_bees` schema exposes those property names but they are ignored look-alikes | grep over `registry-livestock-bees-actions.ts` | source-verified |

## Findings

- **F-04 (Medium):** the catalog's `daily_mite_growth` (0.001/day) is not the effective rate — the tick multiplies it by `MITE_SEASONAL_GAIN = 26` (and the seasonal/thermal factor), so at the day-190 peak the realized growth is up to ≈0.026/day. The published catalog number therefore underestimates the clock by ~26×; an agent budgeting treatment from 0.001 will treat late. Fix: publish the effective daily growth (or the season gain) in the apiary readout/catalog.
- **F-05 (Medium):** treat/requeen/split misuse returns generic `VALIDATION_ERROR` rather than dedicated apiary codes (HB-03). Useful detail is still in `data.reason`, so recovery is possible, but the code is not specific.
- `splitGate` and the requeen path both restore a queenless colony over 25 days; requeening is not instantaneous.
- No caller field can advance mite load, queen status or health: those are tick-owned.
