# Stage 11: Failure modes and recovery

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all refusal codes are registered in `tools/tool-codes.ts` `TOOL_CODES` (`IMPLEMENT_INCOMPATIBLE`, `WORK_WINDOW_CLOSED`, `QUEUED`, `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_SKILL`, `NO_COVERED_STORAGE`, `NO_COVERED_SHED`, `MACHINE_GROUNDED` notices, `SPRAYER_UNCALIBRATED`, `LABEL_VIOLATION`, `NOT_SOLD`) |
| Reachable | PASS | each gate fires before cash/condition/inventory writes |
| Executed | PASS | handlers return early with `{state, code, data}`; `invokeToolCore` commits replacement state only on success |
| Effective | PASS | rejected jobs create no pest control, cash or residue record; queue keeps an actionable path |
| Observable and recoverable | PASS | enabling tools and reasons on refusals and alerts; retry rebinds resources |
| Settled and durable | PASS | no double charge on retry; once-keyed postings |
| Repeatable and economical | NOT RE-PROBED | no fixed-seed run |

## Trace

- **Public tool / schema:** `spray_field`, `configure_machine`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, `activate_work_order`, `resume_work_order`, `settle_machine_auction`.
- **Registration / availability:** codes are checked against `tool-codes.ts` and domain refusals classified (`lat.md/tool-plumbing.md`); dispatcher records them in the transcript.
- **Handler / engine / specific codes:**
  - Underpowered tractor: `checkMachineConfigure` / `machineCapabilityVerdict` → `IMPLEMENT_INCOMPATIBLE` with hp reason.
  - High wind/rain/inversion: `sprayDriftDecision` → `DRIFT_RISK_EXCEEDED`; label checker `WIND_SPEED`/`RAINFAST`/`INVERSION` → `LABEL_VIOLATION`.
  - Untrafficable field: `WORK_WINDOW_CLOSED` / `TRAFFICABILITY` from `workWindowGate`; frozen pause notice in machinery system.
  - Missing/unlabelled chemical: `UNKNOWN_ID`/`VALIDATION_ERROR` at product lookup; short stock `QUEUED` + `INSUFFICIENT_INVENTORY` + `order_input`.
  - Expired PHI/REI/plant-back/buffer: `LABEL_VIOLATION` with state-derived blocks from `sprayLegalContextWithBuffer`.
  - Missing pollinator notification: `POLLINATOR_ADJACENCY` warning with `manage_bees`/`spray_field`, hard block under strict mode.
  - Overdue calibration: `SPRAYER_UNCALIBRATED` notice + over-application/overlap consequences.
  - Grounded/broken sprayer: `MACHINE_GROUNDED` notice, `IMPLEMENT_INCOMPATIBLE` at binding; `repair_machine` recovery alert.
  - Failed cold start: `coldStartRiskPct` + cold-exposure notice naming lay-up; `MACHINE_COLD_EXPOSURE`.
  - Rejected repair: `INSUFFICIENT_CASH`/`INSUFFICIENT_SKILL`/parts refusal, no state change.
  - Failed auction: `not_sold`, `relistFeeCents` posted once, `relist_machine_auction` path.
- **Scheduler/Night:** `autoResumeDecision` and manual `resume_work_order` re-validate operators/machines; weather/zone pauses never auto-resume.
- **Persistence/invariants:** refusal paths return the original `state` reference; post-invoke invariants.
- **Observation:** `buildObservation` surfaces paused orders, alerts and deadlines with enabling tools.
- **Settlement:** rejected jobs post nothing; retry consumes reservations once (`withEquipmentOrderMarker`, order id once-keys).

## Entity-specific checks

- All eleven enumerated failure modes map to a specific, registered code or notice and an actionable next tool.
- A retry rebinds tractor/chemical/operator through the same gates without double-charging or double-spraying; rejected orders never write pest control, cash or residue.

## Findings

- No stage-specific open finding.

Back to the [pack index](README.md).
