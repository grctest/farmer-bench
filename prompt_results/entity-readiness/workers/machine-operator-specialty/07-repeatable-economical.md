# Gate 7 — Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| State fields are durable across ticks/years | `FarmState.machinery.machines[].engineHours/condition/fuelTankL/layUpYearIndex`, `workerSeams[].specialty/skill/fatigue`, `labour.workers[]`; `tick.ts#runTick` invariants after every tick | source-verified |
| Guard paths fail safely | `registry-work-order-activation.ts` returns unchanged state on failed verdict; `runScheduler` pauses rather than mints work; `carry-over.ts#autoResumeDecision` holds/cancels closed windows | source-verified |
| Second-cycle support (source) | `machinery.ts#machineGrounded`, `#machineServiceOverdue`, `workforce.ts#setWorkerSpecialty` and `#trainWorker` operate on persisted state; no per-year reset of specialty/fatigue beyond Night recovery | source-verified |
| Fixed-seed 365-day dispatcher run | **Not re-probed** (operator forbids tests and no probe authorization). No `runtime-probed` claim | not verified |
| Economic inputs priced | `labour.ts#updateWorkerDay`/`settleWorkerPay`; `machinery.ts#dieselQuoteCentsPerL`, `#machineRepairQuote`; `contractor-capacity.ts#bookContractor`; `crop-completion-harvest.ts` harvest loss | source-verified |
| Economic result | `scoreFarmRun` reads NAV from ledger; reference profit figures in `CHANGELOG.md` are `committed-artifact` and do not prove this seed/role profitability | committed-artifact |

## Complete trace

- **Public tool/action + schema:** full tool surface available through `availableToolsForState`; no single "run season" tool — the loop is built from hire/assign/order/activate/repair/refuel/payroll calls plus clock advancement.
- **Registration / availability:** M/A/E mutations, phase-`*` reads, `end_phase`/`end_day` in clock group; reflection phase admits only memory, clock and read tools.
- **Handler:** each tool returns a replacement state; `invokeToolCore` commits it atomically after validation.
- **Engine mutation:** all production/cost state persists in `FarmState`.
- **Scheduler/Night caller:** `createSchedulerSystem` + `createLaborSystem` + `createMachinerySystem` + `createFinanceSystem` run in `tick.ts#CANONICAL_SYSTEM_ORDER`.
- **Persisted state/invariants:** `assertStateInvariants` after every tick and commit; seed-keyed determinism in `core/rng.ts#RNG_STREAMS`.
- **Observation/alert:** `buildObservation` per round; terminal NAV from `scoreFarmRun`.
- **Ledger/NAV:** all money through `postLedgerEntry`; no caller price accepted at sale/settlement gates.
- **Exact source symbols:** `runTick`, `CANONICAL_SYSTEM_ORDER`, `assertStateInvariants`, `scoreFarmRun`, `postLedgerEntry`, `invokeToolCore`, `autoResumeDecision`.

## Assessment

**Not verifiable** for the 365-day repeatability and economic-viability claims: source-only analysis can show that the state is durable and the guard paths are safe, but cannot prove a dispatcher path succeeds or that this role is profitable on any seed. No fixed-seed probe was run. The MO-06 wage/fatigue defect additionally makes any source-derived wage total unreliable until fixed.

## Suggested (not executed) probe

Recorded seed `farmbench-audit-machineop-01`, standard ruleset, one hired `machine_operator` on a tractor/combine, horizon 365 days; drive one till + one harvest with a forced cold start, an overdue 100 h service, a header mismatch and a capacity shortfall; assert `assertStateInvariants` never throws, no duplicate `POST-` ids, hours-to-service non-negative, exact wage = regular + (capped OT × 1.5), and a terminal `scoreFarmRun` breakdown. **Skipped**: no operator authorization and tests are explicitly forbidden.
