# Stage 12 — Economics, profit, invariants and repeatability

This stage reconciles a fixed-seed 365-day season through logistics wages, freight, fuel, payroll penalties and workers comp against grain delivered and settled, checks a second season for persistence, and reports technical support and economic viability separately.

## Evidence matrix

| Claim | Evidence class | Source symbol (file:line) | Result |
|---|---|---|---|
| Wages accrue/settle/pay through ledger | source-verified | `engine/labor.ts:81-167`; `tools/registry/labor-payroll.ts:24-169` | Pass |
| Freight/fuel/queue/shrink post from state | source-verified | `tools/registry/logistics.ts:788-804,1053-1288`; `engine/scheduler/index.ts:1211-1254` | Pass |
| Tick persists driver/freight state and checks invariants | source-verified | `engine/tick.ts:80-103`; `engine/state/invariants.ts:1-11` | Pass |
| Year boundary survives (365 d / 1460 ticks) | committed-artifact | `README.md:3-7`; `lat.md/core-primitives.md:25-29` | Pass as artifact, not runtime-probed |
| Unpaid wages excluded from NAV | source-verified | `engine/scoring.ts:1014-1029` | **Fail — LOG-005** |
| Second-season persistence / driver-level profitability | — | no authorized probe; no driver-level fixed-seed measurement | **Not verifiable** |

## Full trace

**Public tool/action + exact schema.** `hire_worker`, `train_worker`, `manage_workforce`, `pay_payroll`, `set_workers_comp`, `schedule_delivery`, `haul_load`, `settle_elevator`, `refuel`, `get_observation`. Schemas are generated closed tables covering each handler key (source-verified in `input-schema-fallbacks.json`).

**Registration / availability.** All single registrations; see stages 1–11. `TOOL_REGISTRY` (`tools/registry.ts:380-428`) is built once; `exportToolSchemas` (586+) and `providerVisibleTools` (519-522) expose one view.

**Handler.** Referenced handlers in stages 1–11. No caller-controlled price survives in the grain sale path: `premiumCentsPerBu` is ignored (`tools/registry/logistics.ts:1040,1440`), freight derives from `freightCostCents(distanceKm, loads)`, drying/shrink from catalog profile, queue cost from `elevatorQueueCost`.

**Engine mutation.** Per-tick chain: `runTick` → `createSchedulerSystem` (fuel/wear/work-order completion) → `createLaborSystem` (fatigue/pay/injury/quit/night passes) → finance night → invariants (`engine/tick.ts:26,80-103`). `applyHaulWorkOrder` moves inventory and posts handling (`engine/crop-haul.ts:24-110`). `settleWorkerPay` accumulates `wagesPayableCents`, settled once by `pay_payroll`; late penalty is quoted/posted incrementally (`engine/finance/payroll-night.ts:97-158`); comp claims post at Night (`engine/labor-system.ts:920-967`).

**Scheduler / Night caller.** `createStandardSystems` (`engine/systems.ts:157-195`) wires scheduler, machinery, labor and finance in canonical order (`engine/tick.ts:26`); `runNightDomainPasses` (`engine/labor-system.ts:583-622`) runs on hired and owner-only farms.

**Persisted state + invariants.** `stateHash` recomputes at commit (`lat.md/remediation-state.md:11-15`, committed-artifact); `assertStateInvariants` runs every tick and on snapshot reads; worker seams, machine fuel, lots, ledger cash and work orders are bounded/validated. Snapshot dedupe `(run_id, tick, state_hash)` and run-store archiving are committed artifacts (`lat.md/remediation-state.md:11-15`).

**Observation / alert.** `get_observation`, payable wall, notices and enabling tools (stage 11). No driver-level P&L readout exists; economics must be reconstructed from ledger postings.

**Ledger / NAV settlement.** `scoreFarmRun` (`engine/scoring.ts`), `computeDetailedNav` and `outstandingObligationsCents` (1014-1029) omit `labour.wagesPayableCents`, so unpaid driver wages are not a NAV liability (LOG-005). Published reference NAVs/profit flags (`README.md:3-5`, `docs/reference/scripted-year-baseline.json`) are committed artifacts checked by `reference:check`; they are not driver-level and were not re-run.

## Technical-support result

**Partially functional.** The hired-driver loop is wired end to end for hiring, skill/CDL-at-activation, payroll, inventory transfer, queue settlement and fuel, and state survives tick boundaries by source inspection. The two dead gate families (LOG-001, LOG-002/006), rejected-haul accounting (LOG-004) and review/attendance gaps (LOG-007) prevent "fully functional".

## Economic result

**Not verifiable.** No dispatcher probe was authorized, `bun test` and the full check chain were not run, and no live provider was contacted. Source arithmetic confirms the wage band and cost paths exist but cannot establish that a fixed-seed season is profitable for this entity. The NAV omission (LOG-005) means any source-derived profitability figure would be biased upward if payroll is deferred. Hired-haul economics are kept separate from CONTRACTOR hauling (`tools/registry/machinery.ts:1224-1319` posts booking cost only).

## Gate assessment

Exposed Pass · Reachable Pass · Executed Partial · Effective Partial · Observable Partial · Settled **Fail (LOG-005)** · Repeatable **Not verifiable**.

**Stage verdict: Partially functional (technical) / Not verifiable (economic).** A second-season repeat and driver-level profitability floor require an authorized fixed-seed probe.
