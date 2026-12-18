# Stage 8 — Repair and parts

**Stage verdict: Fully functional**
**Evidence class: source-verified** (static). No runtime probe was performed; no dispatcher success is claimed.

## Scenario / provenance
Seed / ruleset / opening scenario / horizon: **none used** (source-only). No fixed-seed repair dice or cash-outcome probe was executed.

## Requirement
Parts delay 0/5 peak/2 baseline, downtime 2 or 4 days, express 1.5× cost, yard repair half cash with skill ≥0.5 and 4 crew-hours; exact schema for full/express/yard; rejected quote consumes nothing; condition/hours recover to quoted state.

## Evidence matrix

| Gate | Verdict | Source symbol | Evidence |
|---|---|---|---|
| Parts delay 0/5/2 | Pass | `machinery.ts#repairPartsDelayDays` (997-1003) | In stock → 0; out of stock peak → 5; baseline → 2. |
| Downtime 2 or 4 | Pass | `machinery.ts#repairDowntimeDays` (1011-1039) | `base = conditionGain<=20 ? 2 : 4`; + parts delay − express(1) − yard(1), floored at 1. |
| Express 1.5× | Pass | `machinery.ts#REPAIR_EXPRESS_MULTIPLIER=1.5` (994), `#repairQuoteCents` (1042-1054) | `base = max(1, resale × gain/100)`; express multiplies by 1.5. |
| Yard half cash + skill + 4 h | Pass | `machinery-repair.ts#repairToolEntries` (53-91), yard branch (248-286,355-368), `REPAIR_YARD_LABOUR_HOURS=4` (40) | `vendor:'yard'` requires stocked spare-parts lot and an employed worker with `skill ≥ 0.5`; charges 4 crew hours with 1.5× overtime; yard quote is half cash (machineRepairQuote). |
| Exact schema exposed | Pass | `repairToolEntries` inputSchema `Type.Object({machineId, conditionGain?, vendor?, workerId?, express?})` | `repair_machine` domain machinery, phase M/A/E, closed schema; `get_machinery_status` discloses quote. |
| Rejected quote non-destructive | Pass | handler guard order + `ALREADY_SETTLED` once-key (322-334), `INSUFFICIENT_CASH` (342-350), `PARTS_UNAVAILABLE` (248-262), skill refusals (179-235) | All refusals return original `state` before any parts/days/cash write; once-key prevents replay double-consumption. |
| Condition/hours recover | Pass | `machinery.ts#repairMachine` via handler (369-388), `withRecomputedResale` | `repaired` condition/hours/NAV recomputed from quoted gain; `outOfService true` until `readyTick`; completion pass clears it (`completeReadyRepairs`, machinery-system.ts:269). |

## Complete trace
- **Public tool/action + schema:** `repair_machine` with `vendor`, `express`, `conditionGain`, `workerId`; full/express/yard paths in one exact schema.
- **Registration / availability predicate:** `repairToolEntries` in `TOOL_REGISTRY` via `tools/registry.ts`; `machine-capability.ts` refusals point to `repair_machine`.
- **Handler:** resolves machine, validates gain/vendor/worker/parts/cash, builds one `machineRepairQuote` (single settlement authority), stamps `outOfService/readyTick/repairResumeWorkOrderIds`, posts ledger.
- **Engine mutation:** condition/NAV via `repairMachine`, inventory `spare-parts` decrement for yard, worker hours/pay accrual.
- **Scheduler/Night caller:** `completeReadyRepairs` clears out-of-service at ready tick and resumes exactly `repairResumeWorkOrderIds` (`pausedWorkOrderIdsForMachine`).
- **Persisted state / invariants:** `machine.condition`, `engineHours`, `readyTick`, `repairResumeWorkOrderIds`, `inventory`, `worker.payAccruedCents`; post-invoke invariants.
- **Observation / alert:** `get_machinery_status` exposes `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`; `publishedQuoteCents` retained for audit with explicit note that `repairQuote` is the settlement authority.
- **Ledger / NAV settlement:** `partsCents + labourCents = repairs debit`; once-keyed; NAV recomputed from stable basis.
- **Exact source symbols:** `engine/machinery.ts#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairQuoteCents`, `#REPAIR_EXPRESS_MULTIPLIER`, `#dealerRepairQuoteCents`, `#repairMachine`; `tools/registry/machinery-repair.ts#repairToolEntries`, `#REPAIR_YARD_LABOUR_HOURS`.

## Resolved since prior audit
No open prior finding maps here; repair paths were source-wired in the historical report and remain so.

## Findings
None at this stage.

Back to the [pack index](README.md).
