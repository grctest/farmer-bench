# Upkeep debt

Deferred upkeep debt is realism-only and the documented haircut has no NAV caller, so the standard no-op control cannot accrue or price it.

- **S** `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight` (`:496`) only calls the deferred accrual branch when `state.runConfig?.rulesetId === 'realism_v1'` (`:543`); `src/farmbench/engine/upkeep.ts#postUpkeepTimeWeightedAccrual`, `#assetDebtHaircutPct` (`:265`) and `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual` implement the realism path.
- **S** `src/farmbench/engine/scoring.ts#scoreFarmRun` has no `assetDebtHaircutPct` caller (grep over `src/` finds the helper only in `upkeep.ts` and public barrels), so a `standard` haircut claim in `lat.md/machinery-labor.md` is not implemented. Finding NP-2 (Medium).
- **R** the seed-1 no-op terminal state had no upkeep-debt accrual notices and no priced haircut; the upkeep *reserve* still posts Nightly as designed.

Verdict: the control legitimately shows zero debt under `standard`; the remaining defect is the unimplemented NAV consequence, not a missing posting.
