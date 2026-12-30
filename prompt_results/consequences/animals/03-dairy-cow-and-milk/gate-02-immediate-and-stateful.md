# Gate 2 — Immediate and stateful

**Verdict: Pass.**
Evidence class: `source-verified`. No runtime probe.

## Required proof

The first material effect changes persisted yield, SCC/grade, tank temperature, hold, treatment or liability state.

## Complete trace tuple

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool / action and schema | `manage_livestock action=collect` (model `milkAndBlock`, `milkComponentPricing`); `manage_livestock action=milk_screen`; `manage_dairy action=treat_mastitis`; `manage_livestock action=treat`; `run_herd_diagnostic kind=scc`; Night `advanceHerdForTick` (no public call needed; `cooler_failure` event + weather) | source-verified |
| Registration / availability predicate | livestock domain present; phase `M/A/E` for mutation tools; Night tick unconditional | source-verified |
| Handler | `collect` block in `registry-livestock.ts#manageLivestock`; `milkScreenLivestock`; `treat_mastitis` in `animal-care.ts`; `runHealthDiagnostic`; `advanceHerdForTick` | source-verified |
| Engine mutation | First persisted writes: collect sets `lastMilkDay`/`lastMilkingOrdinal`/`milkingsToday`/`missedMilkings:0` and creates a milk lot with frozen `scc`, `grade`, `netPriceMultiplier`; blocked collect sets `productUnits` to 0 (decrement) and returns `SCC_DUMPED`/`WITHDRAWAL_BLOCKED`/`COOLER_FAILURE`; `milk_screen` writes `antibioticScreenPositive`; `treat_mastitis` sets `mastitis:0`, `scc<=80`, appends a 16-tick `treatments` record; Night writes `lactationDay+1`, `scc` (decay/uplift), `mastitis`, `tankTempC`, `productUnits` | source-verified |
| Scheduler / Night caller | `engine/livestock.ts#run` → `advanceHerdForTick`; `machinery-system` spill settlement; `advanceHerdDisease` on Night | source-verified |
| Persisted state | `HerdState.scc`, `.mastitis`, `.tankTempC`, `.productUnits`, `.missedMilkings`, `.antibioticScreenPositive`, `.treatments`, `.milkHoldUntilTick`, `.lactationDay`; `InventoryLotState` milk fields; `ledger` | source-verified |
| Observation / alert | Immediate return `data` on the same call (block reason, `scc`, `dumpedUnits`, `netPriceMultiplier`); `get_dairy_status`; `buildObservation` herd detail | source-verified |
| Recovery action | Follow-up `manage_dairy action=treat_mastitis` / `cool_tank` / `service_cooler`; treat with withdrawal; `milk_screen`; collect | source-verified |
| Buyer / disposal gate | Immediate block occurs before a lot is minted for withdrawal/SCC/warm-tank; subsequent sale re-checks via `milkOutletBlock` | source-verified |
| Ledger / NAV settlement | No cash moves at the collect block; dumped units are simply not inventoried (no cash effect); treatment/cooler service post balanced cash entries; productUnits feed `computeNav` via herd value | source-verified |
| Exact source symbol | `src/farmbench/engine/dairy-operations.ts#milkAndBlock`, `#milkSccDiscountFactor`, `#deriveMilkComponents`, `#milkComponentPricing`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | source-verified |

## Gate verdict detail

- Missed milking: `milkingsToday`/`lastMilkingOrdinal` write on collect and `missedMilkings` writes on Night — the first persisted mutation exists and is state-derived.
- Mastitis/SCC: `run_herd_diagnostic kind=scc` recalculates `scc` (`80 + result*420`), and when > 250 records `mastitis` and appends a treatment withdrawal — persisted.
- Cold chain: `nextTankTempC` writes a changed `tankTempC` every tick; `tankDumpShare` derives from it.
- Hold: `advanceHerdDisease` → `applyDairyHpaiMilkHold` writes `milkHoldUntilTick = currentTick + 56`.
- Every effect above is persisted before any settlement, and the sale gate re-reads it.

## Regressions for this gate

- **N-S1 (negative):** with `scc = 760` on a dairy herd, `manage_livestock action=collect product=milk` returns `SCC_DUMPED` with `dumpedUnits > 0` and herd `productUnits` drops to 0.
- **P-S1 (positive):** with `scc = 150` and a cool tank, `collect` returns `OK`, the herd keeps a milk lot with `scc: 150`, and `netPriceMultiplier > 0`.
