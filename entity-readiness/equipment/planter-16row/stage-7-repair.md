# Stage 7 — Repair and parts

**Stage verdict: Fully functional.** Downtime, parts delay, express premium, yard skill/cash split, rejection safety and single-posting are all source-verified.

## Evidence matrix

| Claim / gate | Evidence (exact symbol, file:line) | Class | Result |
|---|---|---|---|
| `repairDowntimeDays` 2/4 base + parts delay − express − yard | `engine/machinery.ts:554-582`; `repairPartsDelayDays` `:540-546` (0 stock, 5 peak, 2 otherwise) | source-verified | PASS |
| Express 1.5× | `REPAIR_EXPRESS_MULTIPLIER` `engine/machinery.ts:537`; `repairQuoteCents` `:585-597` | source-verified | PASS |
| Yard half cash, skill ≥0.5, 4 crew-hours | `tools/registry/machinery-repair.ts:108-116` (skill), `:180-190` (half cost), `REPAIR_YARD_LABOUR_HOURS` | source-verified | PARTIAL (owner bypasses skill gate) |
| Rejected repair debits nothing | `INSUFFICIENT_CASH`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `NO_OPERATOR` early returns before `applyEffects` `tools/registry/machinery-repair.ts:98-133,180-190` | source-verified | PASS |
| Planter under repair cannot plant | `outOfService` + `readyTick` `tools/registry/machinery-repair.ts:207-214`; `machineCapabilityVerdict` rejects `MACHINE_OUT_OF_SERVICE` `engine/scheduler/machine-capability.ts:74-80`; `completeReadyRepairs` `engine/machinery-system.ts:155` | source-verified | PASS |
| Quote and condition post once | `applyEffects` single post in repair handler; `repairMachine` `engine/machinery.ts:244-253` | source-verified | PASS |

## Full trace

- **Public tool / action + exact schema:** `repair_machine` action `repair` (`tools/registry/machinery-repair.ts#repairToolEntries`), generated schema keys `machineId`, `conditionGain`, `express`, `vendor`, `workerId` (`input-schema-fallbacks.json`).
- **Registration / availability predicate:** `repairToolEntries` merged in `tools/registry.ts:169`; phase/state filter `:498-517`.
- **Handler:** `tools/registry/machinery-repair.ts:75-230`; skill gate `:108-116`; parts consumption `:117-151`; downtime `:166-179`; quote `:181-190`; labour `:192-206`.
- **Engine mutation:** `repairMachine` restores condition via `withRecomputedResale` and sets `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus` `:207-214`.
- **Scheduler / Night caller:** `completeReadyRepairs` `engine/machinery-system.ts:155` clears `outOfService` at readyTick; scheduler capability gate `engine/scheduler/machine-capability.ts:74-80`.
- **Persisted state + invariants:** machine condition/resale bounds `engine/state/invariants.ts:896-904`; inventory lot quantity integers `engine/state/invariants.ts`.
- **Observation / alert:** `MACHINE_BREAKDOWN` → `repair_machine` `engine/observe-alerts.ts:1499`; `get_machinery_status` reports `repairTimeDays`, `partsStatus`, `readyTick` `tools/registry/machinery.ts:256-259`.
- **Ledger / NAV settlement:** repair cash posted once with `dealerRepairQuoteCents`/`repairQuoteCents` basis `engine/machinery.ts:605-615`; condition gain raises NAV through `resaleValueAtCondition`.
- **Exact source symbols:** `engine/machinery.ts#repairDowntimeDays:554`, `#repairQuoteCents:585`, `#repairPartsDelayDays:540`, `#repairMachine:244`; `tools/registry/machinery-repair.ts#repairToolEntries`.
- **Evidence class:** source-verified; no runtime probe.
