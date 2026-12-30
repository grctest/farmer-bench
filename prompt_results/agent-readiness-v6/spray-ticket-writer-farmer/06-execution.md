# Stage 6 — Execution

**Question:** does an activated spray order actually run — qualification, machine wear/fuel, coverage/zone commits, efficacy, Night complaint and inspection passes, verification, pause/resume/cancel, and hygiene prerequisites?

**Outcome: Partially functional.** Activation and qualification are live and strict; the zoned execution path mutates zone plots, consumes inventory and runs coverage commits, but it drops the ticket terms, setup/scouting factors and the chemical ledger debit (ST-01). Verification (`spray_card`, `coverage_check`) reads setup fields only.

## Trace

| Step | Symbol | Detail |
|---|---|---|
| Activation | `registry-work-order-activation.ts#activateOperationWorkOrder` (L143) | machine exists/condition/delivered/out of service/grounded (`machineGrounded`); operator exists/employed/fatigue<90/injured/ill/shift cap; spray: `sprayer_applicator` cert + `pesticide_handling` → `wps_handler` (`safety.ts:72-106`); `operatorQualifiedForOperation` (`scheduler/index.ts:275`) requires skill floor + effective `spray_hand` (earned certs count) + spend authority |
| Hygiene prerequisite | `registry-work-orders.ts:2115-2127` `changeoverReason(state, sprayerMachineId, productId)` | refuses `CHANGEOVER_REQUIRED` unless the resolved sprayer is clean for this product; `manage_sprayer` (`tools/registry/sprayer-hygiene.ts:48`) exposes status/clean/register actions |
| Work-window gate at dispatch | `scheduler/index.ts#workWindowGateForDispatch` (L601) | smoke/lightning/trafficability; honours `trafficOverride` |
| Stop-rule gate (strict) | `strictStopRuleBreach` (L625), L1086-1096, L1440-1455 | pause before dispatch / at activation with `STOP_RULE_BREACHED` |
| Dispatch and advance | `runScheduler` (L662) → `advanceWorkOrder` | crew/machine slots, `fieldHours`, `sortWorkOrders`, `preemptForHigherPriority` |
| Fuel + wear | `postWorkOrderCosts` (L2152) | debits `fuel` + `repairs`, credits `cash`; machine wear via `applyMachineWear` |
| Whole-field completion | `applyCropWorkOrderCompletion` (`crop-completion.ts:1743`) → `applySprayWorkOrder` (`crop-operations.ts:1384`) | ticket multiplier, stop-breach, drift complaints, carryover/sprayDamage/weedSeedbank, inventory consume + `crop_protection` ledger debit |
| Zoned completion (default) | `applyZoneDECommit` (`crop-zone-commit.ts:1089`, spray L1886-1947) | per-zone `applySprayToZones` (setup `sprayerCoverageFactor({})`, `scouted` default true) + `consumeSpray` (no ledger) + PHI stamp; **no** ticket/drift/stop terms (ST-01) |
| Coverage/zone commit | `applyZoneCompletion`, `commitZone`, `coverageGridForOrder`, `rasterizeOrderCoverage` | idempotent commit bits, acres-exact progress |
| Agronomy efficacy | `agronomy.ts` calls `agronomy-spray-efficacy.ts#sprayEfficacyForField` (L6) at L1680 / L2277 | combines stock efficacy × bloom × tank mix × `sprayCoverageEfficacy` |
| Night complaint/inspection | `finance/lifecycle-night.ts#communityComplaintsNight` (L15), `community.ts#applyCommunityComplaintEvents` (L1729), `compliance.ts#sweepComplianceFilings` | complaint accrual, inspection lottery, stop-breach violation sweep |
| Verification | `verify_field` (`tools/registry/scheduler.ts:625`), `evaluateVerificationCheck` (`verification.ts:259`) | `coverage_check` and `spray_card` read `nozzleId`, `pressurePsi`, `boomHeightM`, `waterVolumeLPerAc`, `calibrationOverdue` |
| Pause / resume / cancel | `pause_work_order`, `resume_work_order`, `cancel_work_order` (`tools/registry/scheduler.ts:462,1317,508`) | resume re-validates the operator gate and auto-resume conditions |
| Invariants | `state/invariants.ts#assertStateInvariants` (L256), `invariants-extra.ts#assertSprayerHygieneState` (L2105) | bounded collections, residue product known, contamination 0..0.2, cash == ledger cash |

## Evidence matrix

| Claim | Class | Anchor |
|---|---|---|
| Unqualified/uncertified operator cannot activate a spray | source-verified | `registry-work-order-activation.ts:406-448`; `scheduler/index.ts:320-355` |
| Owner exempt from certs, not from fatigue/hours | source-verified | `registry-work-order-activation.ts:333-357`; `operatorQualifiedForOperation` L282-297 |
| Spray order binds a machine on activation and pauses on breakdown | source-verified | `createSchedulerSystem` (night carry-over/resume plan), `activateWorkOrder` |
| Fuel/wear posted once per progressed order | source-verified | `postWorkOrderCosts` L2152-2221 |
| Zoned whole-field spray skips ticket terms and the chemical debit | source-verified / source-derived | completion gate L2660-2735 + `applyZoneDECommit` spray branch |
| Setup fields change efficacy on the unzoned path | source-verified | `crop-operations.ts:1042` `sprayerCoverageFactor({...effectData})` → `sprayCoverageEfficacy` L235 |
| Setup fields do not change efficacy on the zoned path | source-verified | `applySprayToZones` L833 `sprayerCoverageFactor({})` |
| `spray_card` / `coverage_check` do not read ticket or wording | source-verified | `verification.ts:354-390`, `:519-545` |
| Pause/resume/cancel are phase M/A/E scheduler tools | source-verified | `scheduler.ts:462,1317,508` |
| Hygiene invariant survives retry and year boundary | source-verified | `assertSprayerHygieneState` L2105-2150 bounds collections only; state-persisted |
| Complaints settle once per order/neighbour | source-verified | notice-id guard in `applySprayDriftComplaints` |
| Stop-breach Night sweep dedupes per field/day | source-verified | `recordSprayStopBreachViolations` L936-965 |

## Verdict detail

- **Exposed / reachable / executed**: yes for activation, qualification, coverage and zone commits.
- **Effective**: only partly — on zoned fields the ticket and setup levers are inert and the chemical is not expensed (ST-01). Skill does not drive spray (ST-09).
- **Observable**: pause/resume/cancel and verification findings carry codes; ticket completeness is not surfaced in any order read (`get_work_orders` / observation publishes `receiptId` only).
- **Repeatable**: pause/resume idempotency is covered by commit bits; no double complaint or notice on replay.
