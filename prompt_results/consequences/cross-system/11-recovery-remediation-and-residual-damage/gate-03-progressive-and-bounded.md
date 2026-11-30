# Gate 03 — Progressive and bounded

Cure, withdrawal, drying, parts, downtime, regrowth, and replacement lead times are bounded with integer settlement and no instant arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Time-bound recovery tools quote duration and cost up front | `src/farmbench/tools/registry/shop.ts` (via `openRepairJob`), `src/farmbench/tools/registry/storage.ts` (via `estimateDrying`) |
| Registration/availability predicate | Restricted products gate which treatments are reachable at all | `src/farmbench/engine/livestock-husbandry.ts#RESTRICTED_PRODUCTS` |
| Handler | Efficacy and quote handlers clamp gain, parts delay, and downtime | `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy`, `src/farmbench/engine/machinery.ts#repairQuoteCents` |
| Engine mutation | Drying, repair gain, and net NAV apply bounded integer-cent deltas | `src/farmbench/engine/drying.ts#estimateDrying`, `src/farmbench/engine/machinery.ts#repairValueGainCents`, `src/farmbench/engine/machinery.ts#repairNetNavCents` |
| Scheduler/Night caller | Parts delay and downtime elapse through the ordered clock | `src/farmbench/engine/machinery.ts#repairPartsDelayDays`, `src/farmbench/engine/machinery.ts#repairDowntimeDays` |
| Persisted state | Withdrawal countdowns, drying progress, and wear history tick down, never vanish | `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `src/farmbench/engine/food-safety.ts#herdWithdrawalActive` |
| Observation/alert | Countdowns and parts delays are disclosed with enabling tools | `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Cull apportions head/value deterministically with largest-remainder rule | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` |
| Buyer/disposal gate | Moisture estimates bound the regrade before sale | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Ledger/NAV settlement | Residue NAV bucket caps credit and floors write-down, applied once | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (`RESIDUE_NAV_BUCKET_CAP_CENTS`) |

Verdict: **Fully functional**

Evidence class: source-verified
