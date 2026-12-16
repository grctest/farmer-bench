# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action | `repair_machine` (dealer/yard/express), `schedule_maintenance`, `manage_shop` jobs, `calibrate_equipment`, `clean_implement`, `refuel` |
| Registration | machinery domain, phase `*` (dispatcher gates cargo/fatigue) |
| Handler | `machinery-repair.ts#repairToolEntries`; `machinery.ts#repairToolEntries`; `machinery-logistics.ts#calibrateToolEntry` |
| Engine mutation | `machinery.ts#machineRepairQuote` (parts + labour), `#repairMachine` (condition gain via `withRecomputedResale`), `#applyIdempotentRepair` stamps `lastRepairKey`/`lastRepairTick`; `machinery-system.ts#completeReadyRepairs` resumes persisted paused orders |
| Persisted state | condition, resale, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`, `lastRepairKey`, service clocks |
| Observation/alert | `REPAIR_COMPLETED` notice with resumed ids |
| Recovery action | bounded gain: `conditionGainApplied = min(100, condition+gain) - condition` |
| Buyer/disposal gate | post-repair condition prices the sale |
| Ledger/NAV | `repairs` debit / `cash` credit exactly `partsCents + labourCents`; NAV gains only the appraisal-uplift |
| Exact source symbol | `machinery.ts#machineRepairQuote`; `machinery.ts#applyIdempotentRepair`; `shop.ts#completeRepairJob` |
| Evidence class | source-verified |

**Verdict: PASS.** Recovery is paid, bounded and idempotent: `repairCompletionKey`
binds machine+tick+gain and `isRepairDuplicate` runs before the ledger post and
the condition heal. Scheduled service cannot mint NAV because
`machineMaintenanceCostCents` is `max(quote, navGain)`. Residual damage stays in
engine hours/odometer (only a *service* resets those).
