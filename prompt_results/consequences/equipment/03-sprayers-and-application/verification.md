# Verification - sprayers and application

Evidence classes: **source-verified**, **committed-artifact**,
**runtime-probed** (none), **historical**. Run identity: seed 1,
standard/`realism_v1`, full observability, baseline perturbation, pragmatist
stance, 365 days (730 for year-boundary reasoning).

## Source-derived checks performed

| Check | Result | Anchor |
|---|---|---|
| Both sprayers exist with the stated specs | Confirmed | `src/farmbench/catalog/data/equipment.json` (`sprayer_pull_60ft` T1 tractor 75 hp 18.3 m 7 ac/h; `sprayer_self_propelled` T3 36.6 m 14 ac/h 12 L/h 400 L 35-day lead, `spray`+`transport_machine`) |
| Opening fleet owns only the pull-type | Confirmed | same file `starting_fleet`; `scenario.ts#buildStartingState` |
| Spray booking is registered and phase-gated | Confirmed | `field-work.ts#fieldWorkToolEntries` order 15, `M/A/E`; `registry.ts#availableToolsForState` |
| Label gate covers wind, drift, inversion, rainfast, temperature, rate, annual rate, RUP, stage, crop, stage window, plant-back, pollinator, buffer, PHI, REI | Confirmed | `application-constraints.ts#checkApplicationLabel` |
| Spray completion consumes product and posts balanced entries | Confirmed | `crop-operations.ts#applySprayWorkOrderCore` (inventory loop, `postLedgerEntry`) |
| Residue is written only for a registered machine | Confirmed | `sprayer-hygiene.ts#recordSprayResidue` |
| Changeover refusal reads the persisted residue mode | Confirmed | `sprayer-hygiene.ts#changeoverReason`; `registry-work-orders.ts` line 2026 |
| Contamination is per machine and per field, capped 0.2 | Confirmed | `sprayer-hygiene.ts#recordContamination`, `#contaminationFactor` |
| `sprayResidueRefusal` is called by an outlet | **Refuted** - no caller | full-source search; only `sprayer-hygiene.ts` lines 410-438 |
| Boom-spill writer/containment is reachable | **Refuted** - no caller | only `sprayer-hygiene.ts` lines 454-527 |
| Machine-spill writer/containment is reachable | **Refuted** - no caller | only `machinery.ts` lines 2346-2389; `settleMachineSpills` private |
| Generic waste spill record/contain is reachable | Confirmed | `operations.ts` `record_spill` (58), `contain_spill` (59) |
| Calibration overdue applies over-rate and Night waste | Confirmed | `machinery-system.ts#applyCalibrationConsequences`; `calibration.ts#calibrationOverdue` |
| Over-apply stamp exists before settlement in all cases | **Refuted for single-tick completions** | `systems.ts` orders scheduler before machinery; `crop-operations.ts` fallback requires `calibrationDays` |
| Annual rate counter resets each year | **Refuted** - no reset writer | `crop-operations.ts` lines 990, 1121-1125 |
| `registerSprayer` preserves every hygiene field | **Refuted** - drops `boomSpills` and `contaminationByMachine` | `sprayer-hygiene.ts` lines 215-225 |
| Pesticide storage expiry rolls across the year | **Refuted** - truncated to day 365 | `sprayer-hygiene.ts` lines 838-842 |
| Pollinator notice id is stable and unique | **Refuted** - list-length id, no dedupe | `sprayer-hygiene.ts` line 785 |
| Record caps prune or have a recovery | **Refuted** - permanent `RECORD_CAP_EXCEEDED` | `sprayer-hygiene.ts` lines 31-35, 714-716, 782-784, 821-823 |
| Caller buffer can only widen the label setback | **Refuted** - caller value replaces it | `work-order-planning.ts` lines 455-466, 531-537; `work-order-label-checks.ts` lines 419-432 |
| PHI violation prices the lot | Confirmed | `crop-completion-harvest.ts` lines 861-885, 1446-1447, 1773-1777 |
| REI override has a worker consequence and a violation | Confirmed | `registry-work-order-activation.ts` lines 729-810 |
| Drift complaint moves neighbour standing and terms | Confirmed | `crop-interventions.ts#applySprayDriftComplaints`; `community.ts#recordDriftComplaint`, `#communityStandingMultiplier` |
| Bloom insecticide reduces harvest pollination | Confirmed | `crop-completion-harvest.ts#harvestBeeHazardFactor` |
| Breakdown pauses, repairs post once and resume | Confirmed | `machinery-system.ts` breakdown branch and `completeReadyRepairs`; `machinery-repair.ts` |
| Cold exposure skips out-of-service and laid-up machines | Confirmed (prior F-03-03 resolved) | `machinery-system.ts` lines 2622-2628 |
| Fire path exists and is once-keyed | Confirmed | `machinery-system.ts#rollMachineFireIgnition`, `#settleMachineFireLoss`; `emergency-response.ts#settleMachineFireCleanup` |
| Machine sale reads hygiene/contamination | **Refuted** | `machinery.ts` sell handler; `equipment-acquisition.ts#sellMachine` |
| NAV reads persisted machine resale and lot value | Confirmed | `scoring.ts#collectRawSums` (machinery at 780-783), `#computeNav`, `#forcedLiquidationNav` |

## Authorized probes

None. No probe was authorized for this audit. No runtime was executed.

## Replay and year-boundary assertions (source-derived, not executed)

- Rollover (`clock.ts#advancePhase`) changes only the clock. Residue,
  contamination, REI/PHI/plant-back, carryover, resistance, wear, debt and
  damaged lots persist (Gate 5).
- `pollinatorNoticeActive` becomes false at the year boundary even within 30
  days (F-03-18).
- `inventoryPesticide` expiry never rolls into the next year (F-03-01).
- `sprayRateByProduct` never resets, so the annual cap becomes lifetime
  (F-03-10).
- The inspection lottery is seeded on the `events` stream per violation id, so
  a replay draws the same outcome and the `inspected` flag prevents a second
  fine (`finance/compliance-night.ts#inspectionLotteryNight`).
- Cleanup and repair once keys (`machine-fire-*`, `spill-cleanup:*`,
  `repairLedgerOnceKey`) make a replayed Night idempotent.
- Spray completion has no journal once key; it is single-shot because only an
  `active -> complete` transition reaches `applyCropWorkOrderCompletion`, and
  the zoned path is skipped when the whole-field path runs
  (`scheduler/index.ts` lines 2644-2706).

## Explicit non-re-probed statement

Runtime was **not** re-probed. No tests, lint, typecheck, `lat check`, full
checks or live model providers were run. Every verdict in this audit is
source-derived or committed-artifact; dispatcher-path success, seeded draws,
second-season termination and economic viability are not claimed.
