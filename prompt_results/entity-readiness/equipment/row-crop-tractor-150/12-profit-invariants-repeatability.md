# 12. Profit, invariants and repeatability

## Scope

Reconcile a full 365-day tractor year, confirm persistence across a second season, verify invariant and scoring coverage, and separate technical support from economic viability.

## Trace

| Gate | Public tool/action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Acquire | `buy_machine` / `lease_machine` | `M/A/E` | handlers | asset appended; equipment debit/credit; lease schedule | — | `machines[]`, `purchaseCostCents`, `leased` | `queuePosition`, `delivered` | cash post once | `tools/registry/machinery.ts` | source-verified |
| Run | work orders | scheduler | per-tick progress | fuel burn, wear, hours, breakdown roll, calibration consequences | Night pass | `engineHours`, `condition`, `fuelTankL`, `lastServiceEngineHours`, `odometerKm` | `get_observation`, `get_machinery_status` | fuel/repair/maint cash | `engine/machinery-system.ts#createMachinerySystem` | source-verified |
| Service | `schedule_maintenance` | phase `E` | Night `runScheduledMaintenance` | resets clock, heals condition | Night | `maintenanceScheduled:false`, `lastServiceEngineHours`, `odometerKm:0` | `MAINTENANCE_COMPLETED` / `_DEFERRED` | `repairs` debit | `machinery-system.ts#runScheduledMaintenance` | source-verified |
| Lay up | `lay_up_machine` / Night | `M/A/E` / Night | `applyMachineLayUp` | 8,500¢ once; protective stamps | Night | `laidUp`, `layUpYearIndex`, `layUpThroughYearIndex` | `MACHINE_LAID_UP` | `repairs` debit | `machinery-system.ts#applyMachineLayUp` | source-verified |
| Sell / auction | `sell_machine`, `*_machine_auction` | `M/A/E` | valuation + settlement | asset removed; cash; gain/loss | — | listing closed; bindings detached | proceeds data | 3% + 15,000¢ | `engine/machinery.ts#auctionSettlement` | source-verified |
| Invariants | every tool | dispatcher | `assertStateInvariants` | validates machine ids, bound machine, lay-up structure, installed field, finite resale | post-invoke | rollback on failure | `INVARIANT_VIOLATION` | — | `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Scoring | run end | — | `scoreFarmRun` | `machinery` NAV = Σ `resaleValueCents`; liquidation breakdown includes machinery | — | — | NAV breakdown | includes asset/costs | `engine/scoring.ts#scoreFarmRun` | source-verified |

## Repeatability and persistence

- Represented state (`engineHours`, `condition`, `lastServiceEngineHours`, `odometerKm`, `fuelTankL`, `laidUp`/`layUpYearIndex`, `coldExposureCount`) is additive and persisted, so a second crop year reads the carried clock rather than resetting it (`machineHoursUntilService`, `machineServiceOverdue`, `applyMachineColdExposure`).
- Guard paths (mud, frost, empty tank, breakdown, cold start, grounded) return early with a pause/notice and do not consume the order's progress on the failing tick.
- `MACHINE_LAY_UP_COST_CENTS` posts once per year; the tool stamps `layUpYearIndex` and the Night pass skips already-protected years.

## Economic result (source-derived, not a probe)

- **Technical support**: all named mechanisms resolve and are consumed; source-verified support is complete with the open mismatches in `findings-and-fixes.md`.
- **Economic viability**: cannot be established without a fixed-seed dispatcher probe. Source arithmetic already shows one adverse mechanic: buying used at 3,675,000¢ immediately revalues the asset to ~1,522,500¢ NAV (F-02). No annual profit figure is asserted here.
- Seed-dependent profitability is deliberately **not** inferred from reference runs.

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Machine state persists across tick/year | source-verified | state fields + Night reads |
| Invariants cover machinery and roll back | source-verified | `assertStateInvariants`, dispatcher |
| Scoring includes machinery NAV | source-verified | `scoreFarmRun` |
| Annual profitability | **not verified** | not runtime-probed |

## Stage verdict

**Partially functional** — the durable state, invariant and scoring seams are wired; end-to-end economic repeatability is not established without a fixed-seed probe, and F-02 is an immediate unfavourable mechanic.
