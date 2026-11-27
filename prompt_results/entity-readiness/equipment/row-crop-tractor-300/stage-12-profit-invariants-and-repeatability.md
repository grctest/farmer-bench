# Stage 12 — Profit, invariants and repeatability

This stage reconciles a fixed-seed 365-day year through acquisition, fuel, maintenance/repair/lay-up, sale/auction, receivables and NAV; checks second-season persistence and guard paths; and verifies invariants/scoring include the asset. Verdict: **not verifiable economically** (no authorized runtime run) with **partial technical support** (invariants/scoring wired, NAV basis defect F02, service clock gap F06).

## Evidence matrix

| Claim | Evidence | Source symbol | Class | Gate | Result |
|---|---|---|---|---|---|
| 365-day horizon and four phases | `DAYS_PER_CROP_YEAR`, `TICKS_PER_CROP_YEAR`, `PHASE_WINDOWS` | `core/calendar.ts`; `engine/clock.ts` | source-verified | Repeatable | Pass |
| Tick runs systems in canonical order then invariants | `CANONICAL_SYSTEM_ORDER`, `runTick`, `assertStateInvariants` | `engine/tick.ts:26-43,80-106` | source-verified | Settled | Pass |
| Machine assets/costs in NAV | machinery bucket + 0.75 liquidation haircut | `engine/scoring.ts:461-462,656-686,813-855` | source-verified | Settled | Pass |
| Invariants include machines and bound resources | unique ids, non-negative values, ledger cash reconciliation | `state/invariants.ts:89-151,697-714,789-844,896-903` | source-verified | Settled | Pass |
| Hours/condition/service persist across ticks | engineHours/condition/lastServiceEngineHours written; snapshots persist | `engine/machinery.ts:175-198`; `engine/machinery-system.ts:1190-1195`; `persistence/snapshot-storage.ts` | source-verified | Settled | Pass |
| Second-season path exists (multi-year runs) | `farmbench run --years 2` documented and horizon conversion by `dayOrdinal` | `README.md:45`; `engine/machinery.ts:367-388` | committed-artifact + source-verified | Repeatable | Pass (source) |
| Guard paths fail safe (mud/frost/dry/breakdown/cold) | source gates in scheduler/machinery system | stages 3/5/6/8/11 | source-verified | Repeatable | Pass (source) |
| Season economically viable for this entity | no fixed-seed run; new purchase needs financing, lease 4.32M¢/yr, 26 L/h × 135¢/L ≈ 3510¢/h | `README.md`/`CHANGELOG.md` reference figures (committed artifact only) | runtime-probed: none | Repeatable | **Not verifiable** |
| NAV after cold exposure is correct | exposure bypasses canonical resale write | `machinery-system.ts:1107-1118`; `scoring.ts:461-462` | source-verified | Settled | **Fail — F02** |
| 500-km service persists as a second clock | dead constant, no seam | `engine/machinery.ts:338` | source-verified | Repeatable | **Fail — F06** |

## Full trace

**Public tool/action and exact schema.** The year is played through the registered public tools (buy/lease, refuel, calibrate, configure, activate_work_order, schedule_maintenance, repair_machine, lay_up_machine, sell_machine/auction tools, end_phase/end_day/sleep). The no-op and `scripted_farm_year` drivers are deterministic regression drivers, not AI evaluations (`README.md:3-5`); neither is this entity's profitability proof.

**Registration/availability predicate.** All relevant tools are single registry entries, provider-visible and phase-filtered (`registry.ts:380-441,498-522`). Phase locks are enforced at the dispatcher (`dispatcher.ts:1014-1035`); Night is non-interactive for mutations, so lay-up/maintenance must be committed in `M/A/E` (the Night passes then execute them).

**Handler and engine mutation.** Acquisition posts equipment/cash or rent/cash; work orders bind and progress with fuel/wear; maintenance/repair/lay-up/sale post balanced ledger entries. All mutations are pure state transitions committed by `invokeToolCore` (`dispatcher.ts:1439-1528`) and advanced by `advanceInteractivePhase`/`advanceSleepDays`. No tool writes `finance.cashCents` independently of the ledger without reconciliation (`engine/effects.ts:136`).

**Scheduler/Night caller.** `runTick` runs scheduler then machinery then finance then scoring then observation in canonical order and calls `assertStateInvariants` at the end (`tick.ts:26-43,80-106`; `systems.ts#createStandardSystems`). `endPhase` advances one phase at a time; `sleep` cascades through the same path (`README.md`/`lat.md/simulation.md#Sleep and multi-day advance`). `scoreFarmRun` reads opening vs terminal on the policy basis and always returns both bases.

**Persisted state and invariants.** Snapshots persist machine state across phases; `assertStateInvariants` runs on every tick and persisted read (`lat.md/invariants.md`). Machine-specific checks: unique machine ids, non-negative resale/purchase cost, unique bound machine ids, ledger cash equals finance cash. There is no invariant tying `resaleValueCents` to `realisticResaleValueCents` (F02), no 500-km clock (F06), and no lease-ownership check (F01).

**Observation/alert.** `buildObservation` and `get_machinery_status` disclose condition, hours-until-service, fuel reserve, lay-up, calibration and sale quotes; NAV uses the terminal-basis rule (`observe.ts:1749-1760`). Machine notices are weak on enabling tools (F07).

**Ledger/NAV settlement.** Every money movement is a balanced `postLedgerEntry` (`ledger.ts:132-192`); `assertLedgerBalanced` runs in the invariant hub. `computeNav` sums `machine.resaleValueCents`; forced liquidation applies the 0.75 haircut; rent, fuel, repairs, contractor expense and sale proceeds flow through the same chart of accounts. A 21-day lead and 26 L/h burn both materially shape viability but are source mechanics, not measured outcomes.

**Exact source symbols.** `core/calendar.ts#DAYS_PER_CROP_YEAR#TICKS_PER_CROP_YEAR`; `engine/clock.ts#PHASE_WINDOWS`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER#runTick`; `engine/scoring.ts#scoreFarmRun#computeNav#forcedLiquidationNav#FORCED_LIQUIDATION_HAIRCUTS`; `engine/state/invariants.ts#assertStateInvariants#assertUniqueIds#assertNonNegative#assertLedger`; `engine/ledger.ts#postLedgerEntry#assertLedgerBalanced`; `engine/effects.ts:136`.

**Evidence class.** Source-verified for mechanics; committed-artifact for README/CHANGELOG reference-profit statements; **no runtime-probed claims**. Reference baseline figures (−2,103,118 / −2,968,792 / +431,722 cents for seeds 1–3) are the whole-farm scripted driver, not this entity, and are not used as evidence of tractor profitability.

## Stage verdict

**Not verifiable (economic) / partially functional (technical).** A fixed-seed 365-day second-season reconciliation requires an authorized dispatcher probe, which was not permitted. Source confirms the asset and its costs enter NAV and invariants, that the year/phase machinery persists across ticks, and that guard paths fail closed; it also confirms F01/F02/F06 block full confidence.
