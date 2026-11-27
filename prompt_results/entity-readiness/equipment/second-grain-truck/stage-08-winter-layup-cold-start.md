# Stage 8 — Winter lay-up and cold start

This stage asks whether laying up the second unit posts the 8,500¢ cost, whether the Night machinery system applies lay-up per unit, and whether cold starts/exposure consume persisted per-truck state.

## Evidence matrix

| Claim | Evidence class | Source symbol | Gate | Verdict |
|---|---|---|---|---|
| `lay_up_machine` sets `layUpRequested: true` on the addressed machine | source-verified | `tools/registry/machinery-logistics.ts:708-...`, `:772` | Exposed / Reachable | Pass |
| `MACHINE_LAY_UP_COST_CENTS = 8500`, `MACHINE_LAY_UP_NOTICE` | source-verified | `engine/machinery-system.ts:968-971` | Exposed | Pass |
| `applyMachineLayUp` invoked by machinery system at Night for each laid-up unit; posts `repairs`/`cash` 8,500¢ once/year | source-verified | `machinery-system.ts:305-309`, `:990-1057` (`:1012-1029`, `:1030-1054`) | Executed | Pass |
| Standard ruleset lays up only opted-in units; realism_v1 automatic in freezing season | source-verified | `machinery-system.ts:991-1001` | Effective | Pass |
| `coldStartFailureRisk = 0.25` with summer diesel in freeze, 0 with winter diesel or no freeze | source-verified | `engine/machinery.ts:998-1004` | Effective | Pass |
| `machineColdExposureLossPct` caps at 8% per night; `exposureCount >= 6` → 0 per year | source-verified | `machinery.ts:1011-1028`; `machinery-system.ts:1097-1118` | Effective | Pass |
| Cold exposure consumes persisted `lastColdExposureYearIndex/Day`, `coldExposureCount`, `coldStartRiskPct`, `layUp*` on each unit | source-verified | `machinery.ts:45-55`; `machinery-system.ts:1086-1119` | Settled | Pass |
| Feb–Apr axle frost restriction applies to both trucks | source-verified | `engine/calibrated-livestock.ts:476-489` — helper exists but has **no callers** | Effective | **Fail (F-SGT-04)** |

## Full trace

**Public tool / action and exact schema.** `lay_up_machine` (`machinery`, `action: lay_up`, `phase: M/A/E`) at `machinery-logistics.ts:708-...`; schema keys (`input-schema-fallbacks.json#tools.lay_up_machine`) include `machineId`/`machine_id`, `daysUntilFreeze`, `fuelLitres`. `refuel` with `grade: winter` stamps `winterDiesel` (stage 5). `get_machinery_status` reports `laidUp`, `layUpYearIndex`, `layUpDay`, `coldStartRiskPct`, `freezing`, `winterDiesel`.

**Registration / availability predicate.** Single registration; no availability predicate; dry-run wrapped.

**Handler.** `lay_up_machine.invoke` resolves the machine by id and stamps `layUpRequested: true` (plus any fuel/grade side-effects). It does not post cash itself; the Night pass posts the cost.

**Engine mutation.** `applyMachineLayUp` (`machinery-system.ts:990-1057`) iterates all machines, skips units not opted in (standard), already laid up this year, out of service, or with active/reserved orders; posts the 8,500¢ `repairs`/`cash` entry; stamps `laidUp: true`, `layUpYearIndex`, `layUpDay`; emits a unique `MACHINE_LAID_UP` notice per machine. `applyMachineColdExposure` (`:1064-1136`) checks `fuelTankL !== undefined` (fuel-regime units only), skips laid-up units, enforces one charge per machine per day and ≤6 per year, computes loss from `machineColdExposureLossPct`, reduces condition/resale, stamps risk/exposure fields, emits notices.

**Scheduler / Night caller.** Both helpers are called only when `clock.phase === 'night'` (`machinery-system.ts:305-309`). `applyMachineOdometer` (realism-only) runs adjacent.

**Persisted state + invariants.** Lay-up and exposure fields are declared on `MachineState` (`machinery.ts:45-55`); condition/resale bounds checked by `invariants.ts:896-903`; notice ids deduplicated by `uniqueNoticeId` where used (`core/ids.ts`).

**Observation / alert.** `observe-alerts.ts:921-939` emits cold-start and laid-up alerts per machine with enabling tools `refuel` and `lay_up_machine`; `MACHINE_COLD_EXPOSURE` notices cite lay-up (`machinery-system.ts:1132`).

**Ledger / NAV settlement.** Lay-up posts cash once; cold exposure lowers condition and resale (`machinery-system.ts:1107-1113`), which flows to machinery NAV (`scoring.ts:461-462`). No caller-controlled amounts.

## Gate assessment

- **Exposed / Reachable / Executed / Effective — pass** for lay-up, cold-start risk and exposure; the per-unit state is real and persisted.
- **Observable and recoverable — pass.** Alerts and rejection codes name `refuel`/`lay_up_machine`.
- **Settled and durable — pass.** Cost and condition persist across the year boundary via `layUpYearIndex`/`coldExposureCount`.
- **Repeatable and economical — partial.** A second winter requires a new opt-in/year; the Feb–Apr axle restriction that should bind every load is advisory-only (F-SGT-04).

Evidence class: **source-verified**; runtime **not re-probed**.
