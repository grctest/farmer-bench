# Verification

Static verification on 2026-12-28 against the current `src/` and non-test `lat.md/` tree at commit `412ab859d65ce51726a7d079937577f6f7ede4d6`. No runtime probe, test, lint, typecheck, `lat check`, full check or provider call was run.

## Evidence contract check

- `source-verified`: all code paths, state mutations, callers, gate checks, observation rows and settlement writes described in this report were read directly in `src/`.
- `committed-artifact`: current constants and default profile names were read from the checked-in source and `lat.md/`.
- `runtime-probed`: none; no minimal fixed-seed dispatcher probe was authorized.
- `historical`: the prior report's “no static-reference findings” is treated as historical and superseded; no old finding is silently carried forward.
- **Explicit non-re-probed statement:** all seed 1/2/3, 365/730-day, replay, retry and terminal-state statements are source-derived designs, not observed runs.

## Source anchors checked

| Requirement anchor | Present | Live caller / outcome |
|---|---|---|
| `care.ts#careStatus`, `#herdIsNeglected`, `#daysSinceFed`, `#daysSinceWater`, `#daysSinceVet`, `#penCleaningDueDays` | yes | Night tick via `advanceHerdForTick`; observation via `herdCare` |
| `herd-state.ts#HerdState.care` | yes | persisted `HerdCareState`; checked by `invariants-community.ts` |
| `livestock-reserves.ts#reserveCoverageDays`, `#conditionTrendIsFalling`, `#hungerTierForShare`, `#thirstTierForShare` | yes | Night sufficiency, alerts and herd projection |
| `livestock-tick-helpers.ts#settleMortality` | yes | Night livestock tick; persists `mortalityHeadLost` / `tickMortalityDebt` |
| `herd-state.ts#HerdState.missedMilkings` | yes | written by Night dairy tick and reset by collect after a session |
| `dairy-operations.ts#missedMilkingFactor`, `#dailyMilkKg`, `#milkGrade`, `#dairyTankTick`, `#tankDumpNotice` | yes | Night tick and milk collection; outlet gate uses `milkGrade` |
| `timing-curves.ts#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR` | yes | `crop-completion.ts` planting fitness |
| `scheduler/carry-over.ts#autoResumeDecision`, `#AUTO_CANCEL_PAUSED_DAYS`, `#cancelParityKindForOrder` | yes | Night carry-over and pause resume decisions |
| `scheduler/work-orders.ts#WorkOrderState` | yes | persisted orders and cancellation transitions |
| `machinery.ts#machineHoursUntilService`, `#machineServiceOverdue`, `#applyMachineWear`, `#breakdownHazard`, `#MACHINE_SERVICE_INTERVAL_HOURS` | yes | machinery Night tick, calibration/fuel, dispatch and observation |
| `calibration.ts#calibrationOverdue`, `#CALIBRATION_KINDS` | yes | regime fuel, crop/forage/dairy effects and `calibrate_equipment` |
| `waste-system.ts#wasteCollectionDue`, `#WASTE_COLLECTION_INTERVAL_DAYS`, `#deadStockDeadlineHours`, `#noticeFineCents` | yes | `advanceWasteNightTick`; **collection has no settlement and notice-to-comply has no writer** |
| `compliance.ts#recordViolation` | yes | available compliance writer; not called by waste Night omission path |
| `wellbeing-system.ts#advanceOwnerWellbeing`, `#workOrderSlipRate` | yes | Night labour tick and scheduler |
| `scheduler/capacity.ts#fatigueCapacityMultiplier`, `#capacitySlipRisk` | yes | `capacityResourcesForState` / `phaseCapacity` |
| `care.ts#careTaskClaimedThisTick`, `#careTaskClaimedThisDay` | yes | tick guard used; day guard only caps health gain and is not a payment guard |
| `runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs` | yes | runner boundary; echoed/ignored labels |
| `waste-system.ts#wasteNightLiabilityAccrualCents`, `#WASTE_NIGHT_LIABILITY_CAP_CENTS` | yes | Night spill liability accumulation |
| `observe-alerts.ts#namedDeadlines`, `#noticeEnablingTool`, `#herdDecisionProjection` | yes | observation and prompt; `MAINTENANCE_DEFERRED` lacks a mapping |
| `observe.ts#buildObservation` | yes | readiness, alerts, deadlines and herdCare fields |
| `providers/prompt.ts#buildDayPrompt` | yes | severity-ranked alert/deadline curation before prompt |
| `ledger.ts#postLedgerEntry`, `#accountBalanceCents` | yes | balanced ledger writer with `onceKey` guard |
| `scoring.ts#computeNav`, `#scoreFarmRun` | yes | NAV and final score |
| `food-safety.ts#lotConsumptionBlock` | yes | shared outlet consumption/refusal gate |
| `livestock-sale-gate.ts#livestockSaleGate` | yes | live cattle/meat sale refusal gate |
| `state/invariants.ts#assertStateInvariants` | yes | invariant hub; care/waste/machine/wellbeing validators are registered |

## Evidence hashes

SHA-256 of the audited source files used for the principal conclusions:

```text
6e2038df3954ccc6b5cd1d435a97eb7872cbfbd5ce02be16e00afd9a24572e26  src/farmbench/engine/care.ts
e7f5d1b19e466a5e15eaf3d16d0ed4cfd3eed1961ee38bdc9ce39ba88b3c2f36  src/farmbench/engine/livestock-tick.ts
52ff9ba2cee7bdbfb32c6896effe9d3f1c617c73d21f41c05ff0e9ee60acef7d  src/farmbench/engine/livestock-tick-helpers.ts
e4a4ab81d2f10a43b2309d344b028db3449da9ac183983c8993317cdd12da1a6  src/farmbench/engine/livestock-reserves.ts
cedb46c958a725c728f2f9453ab31595f6898bf274f0b055e28727b55d901413  src/farmbench/engine/dairy-operations.ts
74d107f23f6c5ec237c549d7ecda1eb0551333da32e99b41170a392ef959bbe1  src/farmbench/engine/waste-system.ts
d86d1c8929398f1966095719a0486f765e703f30994b1b322a884edcbd786239  src/farmbench/engine/machinery-system.ts
2136d3007fc6d2b8c2927e9e0c17bfb1062968d81643f0375589eacb5c56f1c5  src/farmbench/engine/calibration.ts
080d50269da2bcedff66961e524c0fa2e36ea576c4f6c94e7365ac2c277cd86b  src/farmbench/engine/wellbeing-system.ts
dca8ddc73966736ff53443a43141e9ea26adade4f208a4a7c32bc5716be00e8c  src/farmbench/engine/scheduler/carry-over.ts
b1b05288150d8a0b939ed5aa6dedebe291260190a2969207d918a78ea98a4c49  src/farmbench/engine/scheduler/capacity.ts
e936527c25a65bf2b6b7d283b0847f86cecf091a2b96399d62198debe4caf72e  src/farmbench/engine/scheduler/index.ts
```

## Source-derived checks and assertions

1. **Care aging across year boundary:** `clockOrdinal = yearIndex * 365 + day`; day 365/year 0 to day 1/year 1 is one day. No reset of `care` was found in phase/year transitions.
2. **Reserve/mortality progression:** `conditionDrift` clamps condition to 1..5; `settleMortality` clamps fraction debt to -0.999..0.999 and integer head loss to current head. Debt persists in `herd.tickMortalityDebt`.
3. **Milking progression:** `missedMilkingFactor` is `max(0, 1 - missed*0.15)` with cap 3; SCC risk adds at most one case and caps SCC uplift at 600; tank dump share is 0 at <=4 C, 1 at >=9 C. `collectLivestock` can only draw existing `productUnits`, so a retry cannot synthesize missed yield.
4. **Work-window persistence:** `pausedDays` and `overdueDays` use absolute run days when year index is supplied. Cancel at 21 days is terminal; `resumeWindowOpen` uses absolute day comparison and does not reopen after rollover.
5. **Maintenance persistence:** `repairMachine` uses `withRecomputedResale(machine, condition + gain)` and does not alter `engineHours` or `odometerKm`. Only `runScheduledMaintenance` sets `lastServiceEngineHours` and `odometerKm = 0`, after a paid service.
6. **Waste settlement:** spill liability uses `wasteLiabilityPostedKey` without a year component and a per-tick `wasteLiabilityStamp`; `wasteNightLiabilityAccrualCents` caps one posting at 50,000c. **However, `waste_collection_missed` only appends a notice/marker; no fine/violation.** **No source emits `NOTICE_TO_COMPLY`.**
7. **Owner workload:** fatigue/sleep/stress are clamped 0..100; rest caps reductions at 18/25; fatigue capacity is floored at 0.5; `heroScheduleDetected` has no production caller.
8. **Exactly-once boundary:** `careTaskClaimedThisTick` prevents same phase duplicates. `careTaskClaimedThisDay` prevents health stacking only; the handler still charges and credits on a later-phase same-day attempt.
9. **Attestation:** caller grade/health/price fields are listed in `CALLER_ATTESTATION_ARG_KEYS`; validation either rejects (closed schema) or echoes them in `ignoredArgs`. Settlement reads persisted lot/herd truth and refuses with the shared gate.
10. **Observation and prompt ranking:** alerts are severity-ranked, deadlines ordered, and enabling tools validated. The known observation gaps are the missing `MAINTENANCE_DEFERRED` tool mapping and the `predation`-only deadstock alert.

## Verification limitations

- The audit cannot certify runtime determinism, terminal-state reachability or absence of harness faults without a fixed-seed public-dispatcher run.
- It cannot certify economic outcomes in cash/NAV terms because no run was executed; all economic statements are source-level path analysis.
- The prior report's anchor checks were superseded. The new findings are static, reproducible from the cited symbols and hashes.

