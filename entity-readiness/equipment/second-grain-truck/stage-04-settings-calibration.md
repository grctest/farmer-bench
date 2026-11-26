# Stage 4 — Settings and calibration

This stage asks whether tyre calibration and trailer configuration are recorded on the correct truck and whether misconfiguration is rejected with an actionable correction.

## Evidence matrix

| Claim | Evidence class | Source symbol | Gate | Verdict |
|---|---|---|---|---|
| `CALIBRATION_KINDS` = planter/sprayer/combine/tyres; `CALIBRATION_INTERVAL_DAYS.tyres = 365` | source-verified | `engine/calibration.ts:35-43`, `:56-65` | Exposed | Pass |
| `calibrate_equipment` requires `machineId`, validates `kind`, stamps `calibrationDays[kind]` on that machine only | source-verified | `tools/registry/machinery-logistics.ts:41-179` (`:52-63`, `:76-90`, `:143-151`) | Effective | Pass |
| Calibration clock is live: `calibrationOverdue` consumed by `regimeFuelUplift` at Night/scheduler | source-verified | `engine/calibration.ts:71-83`, `:207-228`; `engine/machinery-system.ts:464-489` | Effective | Pass |
| `configure_machine` stamps attachment/header/config on the addressed machine and charges switch time | source-verified | `tools/registry/machinery-configure.ts:19-425`; `engine/machinery.ts:463-524` | Effective | Pass |
| Factory options stamped per unit on buy/lease/configure; unknown ids fail closed | source-verified | `machinery.ts:136-166`, `:348-352`; `machinery-configure.ts:175-...` | Effective | Pass |
| Caller-supplied tyre pressure / load labels do not create fake compliance; `checkMachineConfigure` checks power and attachment capability only | source-verified | `engine/machinery.ts:463-524` | Effective | Partial (no GVW/payload check — F-SGT-04) |
| Provider schema for `buy_machine`/`lease_machine` omits `options` although handlers read it | source-verified | `input-schema-fallbacks.json#tools.buy_machine`; `input-schema-fallbacks.ts:422-571`; `tools/registry/machinery.ts:141`, `:344`, `:713` | Exposed | **Fail (F-SGT-08)** |

## Full trace

**Public tool / action and exact schema.**

- `calibrate_equipment` (`machinery`, `action: calibrate`, `phase: M/A/E`), `machinery-logistics.ts:41-179`; schema keys include `machineId`/`machine_id`, `kind`, `workerId`/`worker_id`/`operatorId`. Without `kind` it applies the legacy +1 condition touch-up (`:64-75`).
- `configure_machine` (`machinery`, `action: configure`, `phase: M/A/E`), `machinery-configure.ts:19-425`; schema keys include `machineId`, `attachmentId`, `headerId`, `cropId`, `operation`, `options`/`optionIds`, `tyrePressureKpa`, `ballastKg`, `implementWeightKg`, `seedPlateId`.
- `buy_machine`/`lease_machine` accept `options` in the handler only (F-SGT-08).

**Registration / availability predicate.** Single registration each; no domain/state predicate; dry_run wrapper applies (`DRY_RUN_DOMAINS` includes `machinery`, `registry.ts:198-209`).

**Handler.** `calibrate_equipment.invoke`: resolves machine by `machineId`, validates kind against `CALIBRATION_KINDS`, optionally charges worker hours through `updateWorkerDay`, then writes `calibrationDays[kind] = dayOrdinal(year, day)` into the addressed machine and reports `nextDueDay`. `configure_machine.invoke`: resolves machine and catalog equipment, validates attachment/header ids against the catalog, runs `checkMachineConfigure` (power requirement, attachment capability, header crop scope), validates option ids, stamps pairing/config on that machine, charges switch hours to a bound active order when present.

**Engine mutation.** Only the indexed machine is changed (`machines[index] = ...`) — no shared caller label can stamp both trucks at once. Calibration state is consumed at Night by `applyCalibrationConsequences` (`machinery-system.ts:297`) and in `regimeFuelUplift` (`:464-489`), where overdue tyres raise fuel burn.

**Scheduler / Night caller.** `machinery-system.ts` night pass applies calibration consequences; the scheduler reads the same machine seam when costing a work order.

**Persisted state + invariants.** `MachineState.calibrationDays`, `configure`, `attachmentId`, `headerId`; validated by `invariants-foundation.ts` / `invariants.ts` bounds on machine fields (condition, hours) but there is no truck-specific "load secured / tyre pressure" invariant — such a field is not part of `MachineState`.

**Observation / alert.** `get_machinery_status` returns `calibrationDays`, `attachmentId`, `headerId` (`machinery.ts:288-290`); `CALIBRATION_STATUS` notices are emitted at night (`machinery-system.ts:334-353`).

**Ledger / NAV settlement.** Calibration worker pay accrues through `labour`; configuration switch time changes work-order progress; neither directly changes NAV except through wear/fuel downstream.

## Gate assessment

- **Exposed — partial:** tyre kind and interval correct; option arguments are not in the provider-facing schema on buy/lease (F-SGT-08).
- **Reachable — pass.** **Executed — pass (source-verified).** **Effective — partial:** per-machine calibration and configuration are real; physical load/GVW settings are not modeled as machine state at all.
- **Observable and recoverable — pass:** misconfiguration returns `IMPLEMENT_INCOMPATIBLE` with reason; calibration rejects invalid kinds with `validKinds`.
- **Settled and durable — pass:** stamps persist on the machine across ticks.
- **Repeatable and economical — partial:** each truck calibrates independently; the advertised "stale calibration on the second truck" scenario is representable, but the overweight-axle scenario is not.

Evidence class: **source-verified**; runtime **not re-probed**.
