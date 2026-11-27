# Stage 5 — Residue holds (honey-humidity-storage)

**Intent.** A residue hold must pause processing/sale before a lot can be cashed (`lat.md/compliance-trade.md#Food safety`).

**Source-verified chain.** `manage_bees action:treat` (`registry-livestock-bees-actions.ts#manageBeesTreat:449`) sets `miteTreatment` and `honeyWithdrawalUntilTick = ticks + (mite_treatment_days + mite_post_treatment_withdrawal_days)*4` (`:561-564`, catalog 42+14 days). Forced treatment additionally sets `chemicalResidueViolation` and zeroes colony honey (`:622-625`). Harvest refuses withdrawal colonies (`registry-apiary-harvest.ts:83-105`) and stamps extracted lots with `lotHoldUntilTick` (`:254-260, 345-347`). `honeyTradeBlocked` (`:36-59`) re-checks `apiarySaleBlocked` at sale time and returns `HONEY_RESIDUE_VIOLATION` or `HONEY_WITHDRAWAL_ACTIVE`; it is called from `tools/livestock/apiary.ts:33`, `registry-livestock-sales.ts:420` and `registry-livestock.ts:2143`. `bees.ts:813-823` publishes a withdrawal alert; `get_bee_treatment_guard` exposes the state.

**Verdict:** holds are enforced at both harvest and every sale path — real state mutation, not notice-only. No blocker; the agent must simply treat before the honey flow or wait out the 56-day withdrawal.
