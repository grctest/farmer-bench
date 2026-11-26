# Stage 4 — Settings and calibration (best and worst)

**Stage verdict:** Partially functional. Calibration clocks and persisted attachment/ballast/tyre stamps are real and consumed by fuel physics, but the skid loader has no catalog attachments to configure (`SL-004`) and attachment compatibility is caller-optional (`SL-008`). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `CALIBRATION_KINDS` includes `tyres`; interval 365 days | `engine/calibration.ts#CALIBRATION_KINDS:35-40`, `#CALIBRATION_INTERVAL_DAYS:56-63` (`tyres: 365`), `#CALIBRATION_WORKER_HOURS:46-53` (`tyres: 0.5`) | source-verified | Exposed | Pass |
| `calibrate_equipment` resets the clock | `tools/registry/machinery-logistics.ts#calibrateToolEntry:41-179` (stamp `:143-149`, next-due `:152-175`) | source-verified | Executed | Pass — stamps `machine.calibrationDays[kind]` as an absolute day ordinal |
| Stale calibration has an effect | `engine/calibration.ts#calibrationOverdue:202+`; `engine/machinery-system.ts#regimeFuelUplift:465-490` (`tyresOverdue: overdue('tyres')` at `:477`), `calibrationFuelUpliftPct` | source-verified | Effective | Pass — stale tyres raise fuel burn through the shared draw |
| `configure_machine` records the attachment, not a caller label | `tools/registry/machinery-configure.ts:315-334` stamps `attachmentId` and `configure.attachmentId`; catalog lookup `:66-88` | source-verified | Effective | Pass (but no loader attachment exists — `SL-004`) |
| Ballast and tyre pressure are bounded and persisted | `machinery-configure.ts:280-313` (bounds from `MACHINE_PHYSICS_BOUNDS`), stamp `:328-329` | source-verified | Effective | Pass |
| Job requiring a missing attachment rejected with configuration path | `engine/machinery.ts#checkMachineConfigure:498-509`; `engine/scheduler/machine-capability.ts:142-218` | source-verified | Reachable | **Fail** (`SL-004`, `SL-008`) — only harvest headers get a hard scope gate; no construct attachment requirement exists |
| 0.5 h / 8 kph switch cost is real | `engine/machinery.ts#ATTACH_SWITCH_HOURS:431`, `#SWITCH_TRAVEL_KMH:436`; `machinery-configure.ts:366-391` | source-verified | Effective | **Fail** (`SL-004`) — `switchHours` is response data only; no engine hours or cash are deducted |

## Full end-to-end trace

- **Public tool / exact schema:** `calibrate_equipment` (`domain: machinery`, `action: calibrate`, `phase: M/A/E`, generated schema admits `machineId`, `kind`, `workerId`/`worker_id`, `operatorId` — `input-schema-fallbacks.json#calibrate_equipment`); `configure_machine` (`action: configure`, `phase: M/A/E`, schema admits `attachmentId`, `headerId`, `cropId`, `operation`, `options`, `ballastKg`, `tyrePressureKpa`, `implementWeightKg`, `seedPlateId` — `#configure_machine`). Validation `runner/tool-validation.ts#validateToolArgs`; aliases `registry-types.ts#normalizeToolArgKeys`.
- **Registration / availability:** `calibrateToolEntry` spread at `tools/registry/machinery.ts:841`; `configureMachineToolEntry` at `:679`; one entry each (`registry.ts:380-441`); both `phase: M/A/E` with no state predicate.
- **Handler:** `calibrate_equipment` validates `kind` against `CALIBRATION_KINDS` (`:76-90`), optionally charges a hired worker via `updateWorkerDay` (`:95-142`), stamps the clock (`:143-149`); `configure_machine` resolves attachment against catalog (`:66-88`), calls `checkMachineConfigure` (`:143-153`), validates options/weight/ballast/tyre (`:162-313`), stamps (`:315-336`).
- **Engine mutation:** `machine.calibrationDays[kind]` absolute day; `machine.attachmentId`, `machine.configure.{attachmentId,ballastKg,tyrePressureKpa,implementWeightKg}`; `state.labour` worker pay/fatigue; option price ledger posting `equipment`/`cash` (`:340-359`).
- **Scheduler / Night caller:** `regimeFuelUplift` (`machinery-system.ts:465-490`) reads `calibrationDays` on every progressed work order and feeds `machineFuelBurnL`; no Night override of `calibrationDays`.
- **Persisted state + invariants:** condition/resale/clock values survive ticks; `assertStateInvariants` (`invariants.ts`) and `invariants-extra.ts#assertConditions` bound condition; `state.machinery.machines` ids unique (`:795`).
- **Observation / alert:** `get_machinery_status` exposes `calibrationDays` and `attachmentId` (`machinery.ts:288-289`); `CALIBRATION_STATUS` notice at `machinery-system.ts:334-353`; due-service deadline at `observe-alerts.ts:717-728`.
- **Ledger / NAV settlement:** calibration consumes worker pay via labour seam; tyre staleness prices through fuel (not a separate NAV bucket); attachment option price posts `equipment` debit / `cash` credit.
- **Callers / rollback / duplicates / units:** `calibrationOverdue` has live callers in machinery-system.ts:472,477,644,778; unknown `kind` and unknown attachment ids fail closed with unchanged state; ballast/tyre bounds from `FOUNDATION_BOUNDS`-backed `MACHINE_PHYSICS_BOUNDS`.

## Finding references

- `SL-004` (High) — no loader attachments; switch time not charged.
- `SL-008` (Medium) — operation compatibility check is optional at the caller.
