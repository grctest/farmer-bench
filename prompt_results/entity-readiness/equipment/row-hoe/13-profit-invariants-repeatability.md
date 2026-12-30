# 13. Profit, invariants and repeatability

## Scope anchor

A fixed-seed 365-day run through purchase/lease, diesel, attach/travel, service,
breakdowns, parts, lay-up and resale must reconcile against booked weed reduction
and crop-injury loss; a second season must prove condition/hours/service/weed
memory persist; guard paths must fail safely. Technical support and economic
viability are reported separately and must not be inferred from one seed.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Deterministic 365-day clock | `engine/tick.ts#CANONICAL_SYSTEM_ORDER`; `advancePhase` | Four phases per day, 365 crop days = 1,460 phase ticks, 16 systems fixed order; `validate` invariants at the end of each tick. | source-verified |
| Persistent condition/hours | `machinery.machines[].condition`, `engineHours`, `lastServiceEngineHours`, `odometerKm`, `resaleValueCents` | Persisted on the machine row; carried across year boundary (`clock.yearIndex`); `get_machinery_status` reads them. | source-verified |
| Second-season memory | `field.weedSeedbank`, `field.weedResistance`, `machine.coldExposureCount` (reset by year), `field.sprayDamage` | Seedbank and mechanical resistance persist on the field; service clocks persist on the machine; year-scoped lay-up uses `layUpThroughYearIndex`. | source-verified |
| Cost accumulation | `ledger.ts#postLedgerEntry`; `finance` account balances | Every `buy/lease`, fuel, repair, service, parts, lay-up, sale/settlement posts balanced ledger rows; `assertStateInvariants` reconciles cash/asset. | source-verified |
| Revenue/crop coupling | `crop-operations.ts` weed completion; agronomy; harvest yield | Hoe pass reduces `weedSeedbank` and can add `sprayDamage`; yield settlement reads the persisted stand. | source-verified |
| NAV / scoring | `engine/scoring.ts#scoreFarmRun` → `computeNav` → `collectRawSums` | NAV = cash + asset resale values (machinery from live state) + inventory + …; a sold hoe leaves the fleet so it is not double-counted. | source-verified |
| Repeatability / guards | dispatcher `assertStateInvariants`; once-keyed ledger; replay markers | Retries are idempotent and failure paths leave state unchanged; guard paths documented in stage 12. | source-verified |
| Fixed-seed probe | — | Not executed (no operator authorization) | not-run |

## End-to-end trace

`buy_machine`/`lease_machine` → `start_work_order`/`activate_work_order` →
scheduler/`runTick` → Night `createMachinerySystem` (wear, fuel, breakdown,
service, lay-up, cold exposure) → `applyFieldOperationCompletion` → agronomy →
harvest settlement → `sell_machine`/`settle_machine_auction` → `scoreFarmRun`.
A second crop year re-enters the same persisted state (seedbank, resistance,
engine hours, last service) with year-scoped lay-up cleared.

## Verdict

**Not verifiable (runtime)** for the full 365-day economics: no fixed-seed
probe was authorised, so no profit claim is made. The source loop that supports a
repeatable season is present (technical support: **Partially functional**, with
F-01 to F-04).

