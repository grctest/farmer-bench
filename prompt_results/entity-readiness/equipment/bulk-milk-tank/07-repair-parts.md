# Stage 7 — Repair and parts

**Stage verdict: Partially functional** (one open finding: BT-REPAIR-ACCEPTS-MILK).

Seed/ruleset/opening/horizon: `audit-bulk-tank-2026` / `realism_v1` / `standard` / day 1–365. Runtime not re-probed.

## End-to-end trace

| Gate | Evidence class | Exact source / reality |
|---|---|---|
| Exposed — repair tool | source-verified | `tools/registry/machinery-repair.ts#repairToolEntries` registers `repair_machine` once (orders 46/46.5) with a closed `vendor` schema (`dealer`/`yard`) and optional `workerId`; hand-written schema declares the flag per `tool-domains.md#Dry run`. |
| Reachable — quote/downtime/parts | source-verified | `engine/machinery.ts#repairQuoteCents` (1042) = `max(1, round(resale × conditionGain/100))`, express ×1.5 (`REPAIR_EXPRESS_MULTIPLIER` 994); `#repairDowntimeDays` (1011) = base 2 (gain ≤20) or 4 + `#repairPartsDelayDays` (997: 0 in stock / 5 peak / 2 otherwise) − express − yard, floored at 1; `#isPeakRepairSeason` (1006) days 110–150 and 270–310. |
| Reachable — yard half-cash with skill gate | source-verified | `machinery-repair.ts`: yard requires a stocked spare-parts lot (`PARTS_UNAVAILABLE`), an employed worker with `skill ≥ 0.5` (`INSUFFICIENT_SKILL`, lines ~179/225) and `REPAIR_YARD_LABOUR_HOURS = 4` crew-hours (line 39, recorded at 491); yard cash is half the dealer quote (line 294+) and runs a day shorter. |
| Executed — rejected repair debits nothing | source-verified | Pre-checks (`UNKNOWN_MACHINE`, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `INSUFFICIENT_CASH`, `PARTS_UNAVAILABLE`, `ALREADY_SETTLED`) return the original `state` before `applyEffects`; `ALREADY_SETTLED` and the `repairLedgerOnceKey` guard prevent a second posting. |
| Executed — machine disabled while down | source-verified | On success the handler sets `outOfService: true` and `readyTick = readyTickAfterDays(...)` (machinery-repair.ts:371–386) and persists `repairResumeWorkOrderIds` from `pausedWorkOrderIdsForMachine` (machinery.ts); `engine/machinery-system.ts` completion pass restores via `repairMachine` (machinery.ts:466) through `#withRecomputedResale` and resumes exactly the paused orders. `bulkTankServiceable` returns false for `outOfService`, so the tank's cooler capacity is 0 while under repair. |
| Effective — quote/condition post once | source-verified | `#repairMachine` returns condition+gain with recomputed resale; the handler posts one balanced repairs/labour/cash set (`applyEffects`) and stamps the job; NAV fold in `scoring.ts:780` reads the recomputed value. |
| **Effective — cannot accept milk while under repair** | **fails for accept; passes for cool** | **BT-REPAIR-ACCEPTS-MILK (Medium, open):** `tools/livestock/registry-livestock.ts#collect` lines 1544–1558 take `boundTank` without a serviceability check and the fallback `find` checks only `machineDelivered` + `milkCapacityL`; a tank `outOfService` or below `GROUNDED_CONDITION` still accepts a milk lot. Cooling is correctly disabled; accepting is not. See `findings-and-fixes.md` for the exact fix and regressions. |
| Observable / recoverable | source-verified | Rejection codes are specific and non-destructive (`PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `REPAIR_ALREADY_PENDING`, `ALREADY_SETTLED`) and name enabling tools; the repair completion pass re-enables the tank. |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| 2/4-day downtime + parts 0/5/2; express 1.5× | source-verified | `machinery.ts#repairDowntimeDays`, `#repairPartsDelayDays`, `#repairQuoteCents` |
| Yard half cash only with skill ≥0.5 and 4 crew-hours | source-verified | `machinery-repair.ts` vendor branch, `REPAIR_YARD_LABOUR_HOURS` |
| Rejected repair debits nothing | source-verified | handler no-op returns + once-key guards |
| Tank under repair cannot cool milk | source-verified | `dairy-operations.ts#bulkTankCoolerCapacityCPerTick`/`#bulkTankServiceable` |
| Tank under repair cannot accept milk | **open defect** | `registry-livestock.ts#collect` 1544–1583 — BT-REPAIR-ACCEPTS-MILK |

## Findings and notes

- **BT-REPAIR-ACCEPTS-MILK** — Medium, open. Fix: require `bulkTankServiceable(tank, state.clock.yearIndex, state.clock.day)` in both collect tank-selection branches and return `COOLER_UNAVAILABLE` + `enablingTool: repair_machine` otherwise. Positive/negative regressions in `findings-and-fixes.md`.
- Auction/sale paths correctly refuse leased kit and once-key the failed-sale fee; no double-posting in repair settlement.

Back to [pack index](README.md).
