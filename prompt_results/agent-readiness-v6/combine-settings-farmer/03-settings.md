# Stage 3 — Settings

**Run record.** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks). All claims below are **source-verified** unless labelled otherwise.

**Stage verdict: Partially functional.** All five settings (`cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`) plus aliases are admitted by the exported schema, validated, persisted on the machine and on the order, and consumed by the single live harvest settlement. The defect is economic, not mechanical: `combineLossFromSettings` is penalty-only — no setting beats the no-settings default, loss has no crop/condition differential, and `groundSpeedKph` has no work-rate cost (`CSF-02`). The separate rotor/cracked helpers belong to a dead Night copy (`CSF-03`, see Stage 6).

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Evidence class |
| --- | --- | --- | --- |
| Exposed | Pass | `harvest_field` extras explicitly list `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm` and aliases in `registry/field-work.ts#654-679` via `schemaWithExtraArgs` (`registry/schema-extras.ts#17`, closed schema with fallback keys). `configure_machine` admits and persists the same five (`registry/machinery-configure.ts#552-642`). | source-verified |
| Reachable | Pass | `parseHarvestSettingFields` (`registry-work-order-harvest.ts#56-165`) maps all aliases and bounds them; `combineSettingsInBounds` (`engine/harvest.ts#415`) is re-applied at activation (`registry-work-order-activation.ts#946`). No hidden prerequisites. | source-verified |
| Executed | Pass | `createHarvestWorkOrder` writes them into `effectData` (`registry-work-order-harvest.ts#497-505`); `applyHarvestCompletion` reads `harvestMachine.combineSettings` merged with `effectData` and calls `combineLossFromSettings` (`crop-completion-harvest.ts#1047-1060`); zoned path calls it in `settleZonedHarvest` (`crop-zone-commit.ts#388-399`). | source-verified |
| Effective | Partial | Quantity/value respond to bad settings via rotor loss and cracked-grain dockage (`crop-completion-harvest.ts#1061-1071`). But in-window and no-settings inputs are **identical** (both zero loss), and no setting yields a positive gain; `groundSpeedKph` is absent from every work-rate/duration path (work rate uses the separate `speedKmh`, e.g. `engine/physics.ts`, `registry-work-orders.ts#638`). `CSF-02`. | source-verified |
| Observable/recoverable | Pass | `get_machinery_status` exposes `combineSettings` (`registry/machinery.ts#710`); the harvest report persists `rotorLossPct`, `crackedGrainPct`, `dockageCentsPerBu` (`crop-completion-harvest.ts#1482-1488`); settings are reconfigurable. | source-verified |
| Settled/durable | Pass | Loss-adjusted quantity and per-unit value are written on lot `L-${order.id}` (`crop-completion-harvest.ts#1407-1469`) with the `combineLossApplied: true` stamp (#1433); NAV counts lot value (`scoring.ts#771-773`). | source-verified |
| Repeatable/economical | Pass | Bounds invariants hold across tick/year (`invariants-foundation.ts#345-362`, #873-874); bad settings fail safely with `COMBINE_SETTINGS_OUT_OF_BOUNDS`/`COMBINE_SETUP_OUT_OF_BOUNDS`/`VALIDATION_ERROR` (`registry-work-order-harvest.ts#91-149`). | source-verified |

## Complete trace

- **Public tool / action + schema.** `harvest_field` with `cylinderConcaveMm` [0,30], `fanRpm` [400,1500], `groundSpeedKph` [2,12], `rotorSpeedRpm`, `sieveOpeningMm` (`registry/field-work.ts#665-678`); aliases `cylinder_concave_mm`, `fan_rpm`/`fanSpeed`, `ground_speed_kph`/`groundSpeed`, `rotor_speed_rpm`/`rotorSpeed`, `sieve_opening_mm` (`registry-work-order-harvest.ts#63-81`).
- **Registration / availability predicate.** `fieldWorkToolEntries` #17 (`harvest_field`, domain `field_work`, phase `'*'`); `machineToolEntries` `configure_machine` (M/A/E); `normalizeToolArgKeys` (`registry-types.ts#354`) maps snake→camel before Ajv validation; `declaredToolArgKeys` produces the closed key set.
- **Handler.** `createHarvestWorkOrder` (`registry-work-order-harvest.ts#233`) → `parseHarvestSettingFields` (#56) → `effectData` (#499). `schemaWithExtraArgs` merges fallback keys + extras (`schema-extras.ts#22-31`); `validateToolArgs` (`tool-validation.ts#252`) compiles the schema and applies the ignored-argument policy — the setting keys are in `fallbackArgKeysFor`/recorded surface, so they are honoured, not rejected.
- **Engine mutation.** `combineLossFromSettings` (`engine/harvest.ts#354-412`) computes `rotorLossPct` (0–25), `crackedGrainPct` (0–0.5), `dockageCentsPerBu = round(price × cracked × 0.5)`. Live completion adds `baseRotorLossPct` only when calibration is overdue (`crop-completion-harvest.ts#1023-1031`), derives `combineQuantityFactor = 1 − rotorLossPct/100` (#1065) and subtracts `dockageCentsPerUnit` from `valueCentsPerUnit` (#1465-1469); lodging adds a bounded header-condition rotor loss (#1034-1043).
- **Scheduler / Night caller.** Work order creation/activation (`registry-work-order-harvest.ts`, `registry-work-order-activation.ts#946`); completion `applyHarvestCompletion` (`crop-completion.ts` → `crop-completion-harvest.ts`); zoned `settleZonedHarvest` → `harvestZone` (`crop-zone-commit.ts#307,1081`); Night combine copy in `machinery-system.ts#1535-1582` is gated out by the stamp (`CSF-03`).
- **Persisted state / invariants.** `machine.combineSettings`, `order.effectData` settings, `lot.harvestReport.rotorLossPct/crackedGrainPct/dockageCentsPerBu`, `lot.combineLossApplied`; invariants `invariants-foundation.ts#345-362,873-880` and `verification.ts#437-446,562-571`.
- **Observation / alert.** `get_machinery_status#combineSettings`; description in `field-work.ts#651` advertises the settings and bad-setting consequences; `COMBINE_SETTINGS_LOSS` notice exists only in the dead Night copy.
- **Ledger / NAV settlement.** Dockage reduces per-unit lot value, rotor loss reduces quantity; NAV lot bucket `scoring.ts#771-773`; oilseed price is converted via `oilseedLbPerBushel` so dockage is per-lot-unit (#1056-1071).
- **Exact source symbols.** `combineLossFromSettings`, `combineSettingsInBounds`, `parseHarvestSettingFields`, `createHarvestWorkOrder`, `applyHarvestCompletion`, `settleZonedHarvest`, `harvestToInventory`, `COMBINE_SETTING_WINDOWS`, `machinePhysicsForOrder`.

## Source arithmetic behind CSF-02

From `combineLossFromSettings` (`harvest.ts#363-405`), every term is a non-negative penalty added to a zero base: concave crack if `<3`, rotor loss if `>20`; fan crack if `>1200`, rotor loss if `<600` or `>1300`; speed rotor loss if `>7` (and `>10`); rotor crack if `>1100`, rotor loss if `<600`; sieve rotor loss if `<6`, crack if `>20`; bounded to 25 % and 0.5. Therefore:

- No settings at all → `{0, 0, 0}`.
- Any in-window tuning (concave 3–20, fan 600–1200, speed ≤7, rotor 600–1100, sieve 6–20) → also `{0, 0, 0}`.
- No term is negative and loss has no crop or condition input (only `priceCentsPerBu` changes the dockage conversion). The best achievable outcome equals the do-nothing default; the persona cannot put *more* bushels in the tank than an untuned operator.
- `groundSpeedKph` appears only in settings/loss/validation code; work rate/duration uses `speedKmh` (a different argument). Slowing down neither costs time nor saves anything, and speeding up is a pure penalty — there is no throughput trade-off.

**Not re-probed.** No harvest was dispatched; the penalty-only structure is proven by reading the current loss function, not by a fixed-seed run.
