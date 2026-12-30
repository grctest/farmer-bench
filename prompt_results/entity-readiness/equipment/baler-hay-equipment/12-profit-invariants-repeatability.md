# 12. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year through purchase/lease, diesel, maintenance, repairs and lay-up against bale quality, spoilage/combustion, contractor fees and ending NAV; repeat a second year; drive the guard paths; confirm `assertStateInvariants`, `postLedgerEntry` and `runTick` hold. Report technical support and economic viability separately.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Invariants run on every post-invoke state | `src/farmbench/runner/dispatcher.ts` `assertStateInvariants(nextState)` (~1660); `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (256) | source-verified | Pass |
| Invariants cover machines and work-order bindings | `invariants.ts` machine seams (`machinery.machines`, condition 0..100, unique ids), work order ↔ machine reference, lay-up shed reference | source-verified | Pass |
| Ledger posts balanced once | `src/farmbench/engine/ledger.ts#postLedgerEntry` (150); once-keys reused by repair/lease/auction | source-verified | Pass |
| Tick loop runs scheduler + machinery + labor/forage | `src/farmbench/engine/systems.ts#createStandardSystems`; `tick.ts#runTick` (83) | source-verified | Pass |
| NAV includes baler + bale inventory | `scoring.ts#scoreFarmRun` (1408): `machinery` sums `resaleValueCents`, `inventory` values hay lots | source-verified | Pass |
| Condition/quality/storage persist across year | state fields (`machine.condition`, `extendedSystems.forage.lots` with `harvestedYearIndex`, `storageId`) — no reset at the year boundary | source-verified | Pass |
| Second-year repeatability | same code paths; `advanceForageNight` year-agnostic; `machineLaidUpForYear` uses `clock.yearIndex` so a prior-year lay-up frees the unit | source-verified | Pass (source) |
| Fixed-seed 365-day end-to-end run | — | runtime | **Not verifiable** (no probe executed) |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | full season via `buy_machine`/`lease_machine`, `manage_forage`, `start_work_order`, `activate_work_order`, `refuel`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`, `sell_machine`/auction. |
| Registration / availability | all registered (see stages 1–11). |
| Handler | handlers mutate state and post via `applyEffects`. |
| Engine mutation | `runTick` runs the standard systems each tick; `advanceForageNight` settles spoilage/combustion; `createMachinerySystem` settles wear/service/lay-up/cold. |
| Scheduler / Night caller | `createStandardSystems` order: scheduler → agronomy → … → machinery → labor → markets → finance. |
| Persisted state & invariants | invariants after every tool call and at tick boundaries. |
| Observation / alert | `buildObservation` and `manage_forage status` expose the full loan/forage/machinery state. |
| Ledger / NAV settlement | `scoreFarmRun` recomputes NAV from state; `forcedLiquidation` applies haircuts (inventory 0.85, machinery 0.75). |
| Exact source symbol(s) | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts`. |

## Detail

- **Technical support** — source shows a durable, invariant-checked, once-keyed accounting loop for the baler: acquisition, fuel, wear, service, repair, lay-up, baling, storage, combustion, sale/auction all post to the ledger and are counted in NAV.
- **Economic viability** — not established. Source-derived arithmetic shows the used-baler NAV cliff (F-BAL-02) and the dead contractor path (F-BAL-01), but no fixed-seed 365-day run was executed, so no entity profitability claim is made.

## Stage status

**Not verifiable** (runtime). Source-verified invariants/settlement live. No runtime probe.
