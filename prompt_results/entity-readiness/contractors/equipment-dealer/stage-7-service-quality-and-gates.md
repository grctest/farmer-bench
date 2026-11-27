# Stage 7 — Service quality and gates (options, calibration, draws)

**Verdict: Partially functional.** Accuracy/bias draws and calibration debits reach real state, but factory options cannot be supplied through the exported `buy_machine` schema and no "calibration kit" exists as a purchasable dealer item.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | Partial | `buy_machine` exported schema lacks `options`/`optionIds`/`option_ids` even though the handler reads them (ED-04). |
| Reachable | Partial | Text-only callers can pass `options` through broad dispatch validation; native callers following the exported schema cannot. |
| Executed | Pass (source-verified) | `parseAcquisitionOptions` validates ids; `calibrate_equipment` stamps calibration days and debits worker-hours. |
| Effective | Pass | Options stamp `configure.implementWeightKg` and price; calibration debits reach fuel, seed error, sprayer overapply, combine fuel. |
| Observable + recoverable | Pass | Options echoed in result; `get_machinery_status` exposes `calibrationDays`, `configure`. |
| Settled + durable | Pass | Option price folded into the single purchase posting; calibration consumes labour/pay seam. |
| Repeatable + economical | Pass | Deterministic; second season path can re-buy and re-calibrate. |

## Evidence matrix

| Element | Current reality | Source symbol (file:line) | Evidence class |
|---|---|---|---|
| Public tool / action + schema | `buy_machine` handler reads `options`/`optionIds`/`option_ids`; exported fallback schema has none of them | `src/farmbench/tools/registry/machinery.ts:136-166, 344-351`; `src/farmbench/tools/input-schema-fallbacks.json` | source-verified |
| Registration / availability | `buy_machine` phase `M/A/E`; `calibrate_equipment` phase `M/A/E`, one entry | `machinery.ts:312`; `src/farmbench/tools/registry/machinery-logistics.ts:41-49`; `src/farmbench/tools/registry.ts:113-193` | source-verified |
| Handler | `resolveFactoryOptions` fails closed on unknown ids; `factoryOptionsAdjustments` sums weight/price; calibrate stamps `calibrationDays[kind]` | `src/farmbench/engine/machinery.ts:715-737`; `machinery-logistics.ts:76-149` | source-verified |
| Engine mutation | Machine `configure.implementWeightKg`; calibration `calibrationDays`; worker hours/pay accrued when a named hand is used | `machinery.ts:446-452`; `machinery-logistics.ts:92-160` | source-verified |
| Scheduler / Night caller | Calibration overdue read in machinery Night pass (`sprayerOverapplyPct`, `planterSeedErrorPct`, `calibrationFuelUpliftPct`, combine) and in scheduler tool | `src/farmbench/engine/machinery-system.ts:472-473, 644-651, 691, 778`; `src/farmbench/tools/registry/scheduler.ts:641`; `src/farmbench/engine/calibration.ts:233-268` | source-verified |
| Persisted state + invariants | `MachineState.configure`, `calibrationDays` part of canonical state; no factory-option invariant beyond bounds on configure weight | `src/farmbench/engine/state/foundation-seams.ts:290-295`; `src/farmbench/engine/state/invariants-foundation.ts:300-341, 755-773` | source-verified |
| Observation / alert | `get_machinery_status` returns `calibrationDays`, `configure` via `attachmentId`; `calibrate_equipment` returns `nextDueDay/nextDueYearIndex` | `machinery.ts:288-292`; `machinery-logistics.ts:162-175` | source-verified |
| Ledger / NAV settlement | Option price in purchase debit; calibration has no direct cash charge for owner default, hired hand accrues pay through `updateWorkerDay` | `machinery.ts:348-354, 463-480`; `machinery-logistics.ts:128-141` | source-verified |
| Bounds ownership | `COMBINE_BOUNDS`/`SPRAYER_BOUNDS` live in `state/foundation-seams.ts`, enforced by `verification.ts` and invariants; calibration debits are separate engine effects, not bound violations | `src/farmbench/engine/state/foundation-seams.ts:125-145`; `src/farmbench/engine/verification.ts:234-306`; `src/farmbench/engine/state/invariants-foundation.ts:328-341, 755-773` | source-verified |

## Full trace

The 0.65/0.20 draw is applied through `adviceQualityMultiplier → adviceBiasScore × adviceConflictDiscount` (`info-network.ts:331-357`) into `fidelityMultiplier` (`info-advice.ts:176-185`), so a poor draw reduces precision. Factory options are five engine-declared ids (`MACHINE_FACTORY_OPTIONS`, `machinery.ts:678-712`): `no_till_coulter`, `precision_seed_meter`, `lime_spreader_kit`, `wheel_ballast_package`, `guidance_rtk_kit`. `parseAcquisitionOptions` validates them and `factoryOptionsAdjustments` adds price and weight; `buy_machine` stamps `configure.implementWeightKg`, which `machinePhysicsForOrder` reads for planting compaction. A capability check exists only in `configure_machine` (`machinery-configure.ts:220-241`), not in `buy_machine`.

`calibrate_equipment` (separate tool, not a purchase option) stamps `calibrationDays[kind]` and consumes worker-hours; `machinery-system.ts` consumes those stamps to apply real sprayer/planter/combine/fuel penalties. **No calibration kit appears anywhere in source or catalog** (repository-wide search for `calibration kit`/`calibration_kit`/`calibrationKit` returns nothing), and `MACHINE_FACTORY_OPTIONS` has no calibration entry. The persona's "factory options and calibration kits" are therefore only half implemented: options are reachable for permissive callers but absent from the exported schema (ED-04); calibration exists as a service, not as a dealer kit that reaches `COMBINE_BOUNDS`/`SPRAYER_BOUNDS` (ED-12).
