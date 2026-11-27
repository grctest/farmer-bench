# Stage 7 — Repair and parts

**Stage verdict: Fully functional (generic machine path).** The repair tool charges once, enforces skill/parts/cash gates, stamps downtime, and blocks capability binding until readiness. This works for a bought or leased wagon as a `MachineState`; it is independent of any ration loop.

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| `repairQuoteCents` / 1.5× express | Full-basis parts quote; `REPAIR_EXPRESS_MULTIPLIER = 1.5` | `src/farmbench/engine/machinery.ts:584-597,537` | source-verified |
| Downtime 2 or 4 days | `base = conditionGain<=20 ? 2 : 4`, floored at 1 day | `src/farmbench/engine/machinery.ts:553-582,575-581` | source-verified |
| Parts delay 0 stock / 5 peak / 2 otherwise | `repairPartsDelayDays(inStock, peak)`, peak = days 110–150, 270–310 | `src/farmbench/engine/machinery.ts:539-551` | source-verified |
| Yard repair half cash, skill ≥0.5, 4 crew-hours | `costCents = quoted/2`; worker skill gate; `REPAIR_YARD_LABOUR_HOURS=4` | `src/farmbench/tools/registry/machinery-repair.ts:24-25,108-114,191-216` | source-verified |
| Quote payable once | Single balanced post per successful invocation; `MACHINE_AT_FULL_CONDITION` rejects a second full-condition repair | `src/farmbench/tools/registry/machinery-repair.ts:60-71,230-310` | source-verified |
| Rejections non-destructive | `UNKNOWN_MACHINE`, `VALIDATION_ERROR`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `INSUFFICIENT_CASH` return unchanged `state` | `src/farmbench/tools/registry/machinery-repair.ts:45-57,72-79,99-131,197-199` | source-verified |
| Cannot work while downtime active | `outOfService`/`readyTick` stamped; capability gate refuses, night `completeReadyRepairs` clears when ready | `src/farmbench/engine/machinery.ts:644-653`, `src/farmbench/engine/scheduler/machine-capability.ts:74-80`, `src/farmbench/engine/machinery-system.ts:492-520` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts:33-38`, phase `M/A/E`) accepts `machineId`, `conditionGain`, `vendor`, `express`, `workerId`/`operatorId`; keys are in its fallback set (`src/farmbench/tools/input-schema-fallbacks.json`).
- **Registration / availability predicate.** One `repairToolEntries` export appended to `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:635`); no duplicate name (`src/farmbench/tools/registry.ts:431-441`).
- **Handler.** Resolves machine, validates `conditionGain`, rejects full condition, validates vendor, checks worker employment/fatigue/skill, consumes a `spare-parts` lot for yard repairs, computes downtime and quote, checks cash, updates worker pay for yard labour, calls `repairMachine`, stamps `outOfService`/`readyTick`, and posts a balanced ledger entry (`machinery-repair.ts:39-310`).
- **Engine mutation.** `repairMachine` restores condition through `withRecomputedResale` (`src/farmbench/engine/machinery.ts:244-253,286-298`); condition and resale NAV rise once, cash falls once.
- **Scheduler / Night caller.** `completeReadyRepairs` clears `outOfService` once `readyTick` passes (`src/farmbench/engine/machinery-system.ts:492-520`); the scheduler's capability gate refuses binding while down (`src/farmbench/engine/scheduler/machine-capability.ts:74-80`).
- **Persisted state + invariants.** `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus` are MachineState seams (`src/farmbench/engine/state/land-state.ts:34-79`); money stays safe-integer (`src/farmbench/engine/state/invariants.ts:896-904`).
- **Observation / alert.** `get_machinery_status` reports readiness fields (`src/farmbench/tools/registry/machinery.ts:256-259`); a breakdown pause alert names `repair_machine` and `activate_work_order` (`src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-alerts.ts:1499`).
- **Ledger / NAV settlement.** Single `repairs`/`cash` posting plus any yard part value and pay accrual (`src/farmbench/tools/registry/machinery-repair.ts:230-310`); `repairNetNavCents` bounds uplift minus cash (`src/farmbench/engine/machinery.ts:633-642`).
- **Exact symbols / evidence class.** All **source-verified**. The repair economics are source-derived; an actual fixed-seed repair call is **not re-probed**.
