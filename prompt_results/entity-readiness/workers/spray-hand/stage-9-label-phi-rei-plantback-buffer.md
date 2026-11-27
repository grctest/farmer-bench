# Stage 9 — Label, PHI, REI, plant-back and buffer gates

Persona: seed `1`, `standard`, canonical opening, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Trace element | Exact source symbol (file:line) | Verified reality | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `spray_field` `src/farmbench/tools/registry/field-work.ts:118-136`; schema admits `harvestDay/harvest_day, hoursSinceApplication/hours_since_application, plantBackElapsedDays/plant_back_elapsed_days, distanceToSensitiveM/distance_to_sensitive_m, bufferM/buffer_m, rateLPerAcre`, but **not** `strict`/`strictLabelMode` (`input-schema-fallbacks.json` → `spray_field`) | Caller can supply all four gate inputs; they are optional and default absent (SH-01), and strict mode is unexpressible (SH-13) | source-verified |
| Registration / availability predicate | `fieldWorkToolEntries`, domain `field_work`, phase `M/A/E` | Single provider-visible entry | source-verified |
| Handler | `createSprayWorkOrder` `src/farmbench/tools/registry-work-orders.ts:893-1204`: `sprayLegalContextWithBuffer(input)` `:1076`, `checkZoneSprayBlocks` `:1084-1104`, `checkStandardSprayBlocks` `:1108-1127`, `applySprayLabelChecks` `:1130-1145` | Legal mirror runs on both paths; refuses only when caller supplies the timing numbers | source-verified |
| Engine mutation | `applicationViolationReasons` `src/farmbench/engine/application-constraints.ts:1097-1180`; `plantBackMet` `:256-264` (undefined elapsed → false), `harvestAllowed` `:153-160`, `reentryAllowed` `:163-170`, `bufferMet` `:173-185`; `recordViolation` via `work-order-label-checks.ts:196` | Rate/wind/pollinator/stage warnings are recorded as `spray_*` violations; PHI/REI/plant-back/buffer blocks are skipped on absent inputs | source-verified |
| Scheduler / Night caller | `checkStandardSprayBlocks` `work-order-label-checks.ts:425-441`; `reiEntryBlocked` at activation `src/farmbench/tools/registry-work-order-activation.ts:425-448`; planting plant-back gate `src/farmbench/tools/registry-work-order-planting.ts:553-560`; harvest PHI `src/farmbench/engine/crop-completion.ts:880-900` | Downstream state-backed gates exist for REI, plant-back and PHI | source-verified |
| Persisted state + invariants | `field.rei`, `field.plantBackUntilDay/RequiredDays` `src/farmbench/engine/crop-operations.ts:674-699`; `field.rei` validated `invariants-foundation.ts:74-83` | Gates persist on field state | source-verified |
| Observation / alert | `get_field_status` publishes `field.rei` `src/farmbench/tools/registry/observability.ts:309`; label table has no read tool (historical v4/F-02 probe suggestion) | REI visible; label ceilings invisible (SH-07) | source-verified |
| Ledger / NAV settlement | `recordViolation` → `compliancePenaltyCents` `src/farmbench/engine/compliance.ts:753-775`; over-rate burn `crop-operations.ts:532-535,710-721`; stop-breach cost `:765-830` | Violations and damage carry real cost | source-verified |

## Full trace

- **Public tool/action + schema.** `spray_field(...)`, `activate_work_order(...)` with `reiOverride/reiAcknowledgedBy`, `plant_field(...)` for plant-back consumption.
- **Registration/availability.** Single registrations; no duplicate/shadow.
- **Handler.** `sprayLegalContextWithBuffer` (`src/farmbench/tools/work-order-planning.ts:307-340`) builds the gate context **entirely from tool arguments**. `checkZoneSprayBlocks` explicitly skips PLANT_BACK when `plantBackElapsedDays` is unknown (`:372,411`); PHI/REI are only evaluated when their inputs are present (`application-constraints.ts:1165,1171`); `bufferMet` returns true when distance is undefined but `checkZoneSprayBlocks` falls back to `field.distanceToWaterM` (`:357-358`). `BLOCKING_LABEL_REASONS = {PHI, REI, PLANT_BACK, BUFFER}` (`work-order-label-checks.ts:240-241`). Consequence: the default call (no timing args) books all four otherwise-hard violations while still recording `applySprayLabelChecks` warnings (SH-01).
- **Engine mutation.** Over-rate damage and seedbank carryover are applied at settlement (`crop-operations.ts:532-742`); REI/plant-back stamps persist; violations feed Night inspection penalties.
- **Scheduler/Night.** REI blocks field entry at activation using `field.rei.untilTick` (state truth, not caller), plant-back blocks planting using `field.plantBackRequiredDays`, PHI blocks harvest using past spray work orders. These downstream gates are **not** the "before the application is accepted" gate the prompt asks about.
- **Persisted state/invariants.** `field.rei` date invariants checked at tick; ` Rei_OVERRIDE_MODES` validated in foundation seams but its consumer `reiEntryOutcome` is unwired (SH-10).
- **Observation/alert.** `get_field_status` REI readout; no public `get_crop_protection_label`.
- **Ledger/NAV.** Violations priced; no silent no-op.

## Seven gates

| Gate | Result | Why |
|---|---|---|
| Exposed | Pass | Tool/schema present (strict mode missing, SH-13) |
| Reachable | Partial | Hard gates bypassable by omission (SH-01) |
| Executed | Partial | Gate code runs but self-skips by default |
| Effective | Partial | Downstream REI/plant-back/PHI gates real; booking gate not authoritative |
| Observable | Partial | Label table and gate inputs hidden (SH-07) |
| Settled | Pass | Violations and damage priced |
| Repeatable | Not re-probed | — |

## Stage verdict

**Partially functional — weakest stage.** The four "hard" label gates exist as code, but their inputs are caller-controlled and absent by default, so a compliant-looking call can book a PHI/REI/plant-back/buffer-invalid spray. Rate, wind, pollinator and stage cuts remain priced warnings by design, and the strict mode that would block them is not in the provider schema.
