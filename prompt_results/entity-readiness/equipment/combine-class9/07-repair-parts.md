# Stage 7 — Repair and parts

**Stage verdict: Fully functional**

Persona seed `combine-c9-audit`, ruleset `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| `repair_machine` quotes through `repairQuoteCents` / `repairNetNavCents` | `machinery.ts#repairQuoteCents`, `#repairNetNavCents`; `tools/registry/machinery-repair.ts#repair_machine` (57) | source-verified | Confirmed |
| Downtime 2 or 4 days + parts 0 in stock / 5 peak / 2 otherwise, −1 express, −1 yard, floor 1 | `machinery.ts#repairDowntimeDays` (1011–1039), `#repairPartsDelayDays` (997–1003), `#isPeakRepairSeason` | source-verified | Confirmed |
| Express 1.5× | `machinery.ts#REPAIR_EXPRESS_MULTIPLIER = 1.5`, `repairQuoteCents` | source-verified | Confirmed |
| Yard repair half cash quote, needs spare-parts lot + worker skill ≥0.5 for 4 crew-hours | `machinery.ts#machineRepairQuote` (1129+), `machinery-repair.ts#repair_machine` yard branch, `hasSpareParts` | source-verified | Confirmed |
| NAV debits true cost once | `repairNetNavCents`, once-keyed ledger (`repairLedgerOnceKey`) | source-verified | Confirmed |
| Shop sequences jobs on parts/bay capacity | `shop.ts#openRepairJob`, `#completeRepairJob`, `SHOP_PARTS`, `DEFAULT_SHOP_BAY_HOURS = 16` | source-verified | Confirmed |

## Complete trace

- **Public tool / schema.** `repair_machine` (`machinery-repair.ts:57`, order 46/46.5, phase `M/A/E`) accepts `machineId`, vendor `dealer`|`yard`, `express`, `conditionGain`, option ids; `manage_shop` (`shop.ts`) offers `order_parts`, `open_repair_job`, `complete_repair_job`, `maintenance_due`.
- **Registration / availability.** Single registration; yard vendor gated on spare-parts on hand and a qualified worker (skill ≥0.5, 4 crew-hours); dealer vendor always available with lead/queue days.
- **Handler / engine mutation.** `machineRepairQuote` builds one record `{partsCents, labourCents, days, vendor, resumeWorkOrderIds, conditionGainApplied, totalCents}` from `fullConditionValueCents`/resale basis; `repairQuoteCents` applies the condition gain and 1.5× express; `repairDowntimeDays` adds parts delay and vendor/express reductions. `repairMachine` restores condition through `withRecomputedResale` (stable basis, no NAV compounding). `openRepairJob`/`completeRepairJob` gate throughput and resume paused orders on completion.
- **Scheduler / Night caller.** `machinery-system.ts` Night pass prices breakdown repairs with `machineRepairQuote` and sets `readyTick`/`outOfService`; the completion pass clears `outOfService` and resumes persisted `repairResumeWorkOrderIds` (B489). Shop jobs call the same `repairMachine` on completion.
- **Persisted state / invariants.** `MachineState.condition`, `resaleValueCents`, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`, parts inventory/worker hours; invariants bound these.
- **Observation / alert.** `get_machinery_status` publishes `partsStatus`, `repairTimeDays`, `repairVendor`, `readyTick`, `repairResumeWorkOrderIds`; quote reads (`quote.ts`) disclose `relistFeeCents`, `repairQuoteCents` and ignored price keys.
- **Ledger / NAV.** `partsCents + labourCents` equals the repairs-account debit; labour is the cash charge, parts the inventory credit; once-keyed so retries cannot double-post; `repairNetNavCents = NAV gain − cost` debits the true cost once.
- **Rejection / rollback.** Missing parts (`openRepairJob` refuses a merely-ordered part), unqualified worker, unknown machine, insufficient cash — all return unchanged state with an enabling tool.

Back to the [pack index](README.md).
