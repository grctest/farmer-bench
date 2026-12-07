# Gate 7 — Recoverable at real cost

Feed/water, rest, bedding, vet, colostrum, targeted drench, treatment and disposal must be
reachable, bounded and charged once; recovery must not erase history or restore full
value free.

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Care tasks | published hours/cost/health delta | `CARE_TASK_SPECS` (`care.ts:58-166`) | source-verified |
| Once-per-tick claim | duplicate claim is a no-op | `careTaskClaimedThisTick` (`care.ts:480`) | source-verified |
| Once-per-day aging | same-day repeat grants no second health credit | `careTaskClaimedThisDay` (`care.ts:500`), `care.ts:538-591` | source-verified |
| Feed credit | inventory-backed; unbacked care cannot mint NAV | `creditCareReserves` (`care.ts:616-704`) | source-verified |
| Colostrum | window 2 days; late feeding refused | `COLOSTRUM_WINDOW_DAYS` (`livestock-nutrition.ts:38`), `giveColostrum` (`:431`) | source-verified |
| Disposal | `dispose` task pairs one carcass per task | `pairedDisposalClear` (`care.ts:725-744`) | source-verified |
| Incident cleanup | paid once per phase | `cleanIncidentLivestock` / `remediatePenLivestock` (`lat.md/livestock-systems.md:83`) | committed-artifact |

## Verdict

Functional. Recovery is paid, bounded and idempotent; a repeat same-day chore stamps the
ledger but grants no extra health, so multi-day debt needs multi-day care. Residual
damage (condition, history) is preserved.
