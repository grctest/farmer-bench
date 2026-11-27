# Stage 4 — Settings and calibration

Entity: `grain_dryer`. Persona parameters: seed 1 selected but not executed; `standard`; canonical opening; 365-day horizon. Runtime dispatcher probes **not authorized**; claims source-derived or committed-artifact intent.

## Verdict

- Overall stage verdict: **Partially functional**.
- Technical support: the 60 °C heat-damage threshold is enforced in `heatDamageShare`, and caller capacity/fuel labels are ignored by `dryBatch`. The calibrated 0.018–0.022 band exists but its accessor is an unused import; drying paths use a hardcoded 0.02 constant and a conflicting catalog band (0.015–0.018). Temperature/exposure are caller arguments with no persisted setting.
- Economic result: no verified calibrated-fuel economics; profitability **not verifiable**.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| Provisional 0.02 and 500 checked against calibrated 0.018–0.022 band | source-verified | band `CALIBRATED_MACHINERY.dryingFuelGalPerBuPerPoint` `engine/calibrated-livestock.ts:444`; accessor `:464-470`; caller list: only unused import `engine/machinery.ts:6`. Drying uses `DRYER_FUEL_GALLONS_PER_BU_PER_POINT=0.02` `drying.ts:48` and `PROVISIONAL_DRYER_FUEL_LITRES_PER_BU=0.02` `storage.ts:116-117` | **fail** (DRYER-003) |
| A calibration action or calibrated value is reachable | source-verified | no calibration tool for dryer; catalog `grain-handling.json:46` publishes 0.015–0.018 as a conflicting band; helper `commercialDryingFeeCents` `drying.ts:792-817` has no callers | **fail** (DRYER-003, DRYER-009) |
| `estimateDrying`/`dryerBatchFuelGallons` use calibrated `fuelLitresPerBu` not a caller label | source-verified | `estimateDrying` uses `dryerFuelGallonsPerBuPerPoint()` `drying.ts:103-107`; `planDryerBatch` uses `dryer.fuelLitresPerBu` but `resolveDryer` always falls back to 0.02 `storage.ts:123-135`; `fuelLitres` is a display field, not a ledger burn | partial (DRYER-003) |
| Temperature governs `heatDamageShare` only above 60 °C | source-verified | `heatDamageShare` `drying.ts:767-779` returns 0 at `<=60`; `dryingHeatShare` reads caller `dryingTempC`/`exposureHours` `infrastructure.ts:58-69` | pass for threshold; partial for source (DRYER-006) |
| Settings observable; out-of-band setting fails safely | source-verified | `ignoredDryerArgs` echoes ignored `capacityBuPerHour`/`fuelLitresPerBu`/`rateCentsPerBu` `storage.ts:401-405,502-504`; `availableHours`/`dryingTempC`/`targetMoisturePct` are honored, not echoed as ignored | **fail** (DRYER-002, DRYER-006) |

## Full trace

- **Public tool/action + exact schema** — `manage_storage dry_batch` schema exposes `capacityBuPerHour`, `fuelLitresPerBu`, `rateCentsPerBu`, `availableHours`, `dryingTempC`, `exposureHours`, `targetMoisturePct` (`tools/input-schema-fallbacks.json`); `manage_storage estimate` exposes `maxMoisturePct`, `moisturePct`, `temperatureC` (`storage.ts:814-839`). Controller purchase schema only `assetKind`/`kind`/`linkedId` (`operations.ts:615-623`) [source-verified].
- **Registration / availability predicate** — single `manage_storage` entry (`storage.ts:1014-1043`) via `TOOL_REGISTRY` `tools/registry.ts:380-429`; no separate calibration tool [source-verified].
- **Handler** — `dryBatch` resolves rate from `dryingRateCentsPerBu(profile)` (catalog fee midpoint, default 8) `storage.ts:137-152,400`; sets target from profile min `:397-399`; computes `heatShare` from caller args `:439-440`; `aerateStorage` derives equilibrium from weather `:603-613` [source-verified].
- **Engine mutation** — `dryGrainLot`/`estimateDrying` (`drying.ts:335-376,79-128`) re-moisture/regrade lot; `planDryerBatch` computes `fuelLitres` display field `drying.ts:470-512`; heat haircut applied to lot value/grade `storage.ts:441-449` [source-verified].
- **Scheduler / Night caller** — controller Night drying uses unrelated `AUTO_DRYER_CENTS_PER_BU_POINT=1` and `AUTO_DRYER_PCT_PER_NIGHT=0.5` (`engine/automation-effects.ts:305-308,364-441`), not the calibrated band [source-verified].
- **Persisted state + invariants** — no persisted calibration/temperature setting on any state; lot carries `dryingFeePaidCents` (`drying.ts:357-369`), `heatDamageShare` only in result data, not on lot (`storage.ts:447` is in the lot copy but not declared in `InventoryLotState`) [source-verified].
- **Observation / alert** — `estimateStorage` reports `fuelGallonsSource: 'generic_provisional_dryer_baseline'` and a `cropFuelGallonsRange` from the catalog band (`storage.ts:888-990`); no calibrated-band readout [source-verified].
- **Ledger / NAV settlement** — fee posted from `rateCentsPerBu` (catalog elevator fee), not from fuel gallons (`storage.ts:460-474`); controller posts `utilities`/`cash` from `AUTO_DRYER_CENTS_PER_BU_POINT` (`automation-effects.ts:416-424`) [source-verified].
- **Exact source symbols** — `DRYER_FUEL_GALLONS_PER_BU_PER_POINT`/`dryerFuelGallonsPerBuPerPoint`/`dryerBatchFuelGallons` (`engine/drying.ts:48,402-439`); `estimateDrying` (`:79-128`); `planDryerBatch` (`:470-512`); `heatDamageShare` (`:767-779`); `commercialDryingFeeCents` (`:792-817`); `CALIBRATED_MACHINERY`/`dryingFuelGalPerBuPerPoint` (`engine/calibrated-livestock.ts:444,464-470`); `dryingHeatShare` (`infrastructure.ts:58-69`); `PROVISIONAL_DRYER_FUEL_LITRES_PER_BU`/`resolveDryer` (`storage.ts:116-135`); `AUTO_DRYER_*` (`automation-effects.ts:302-308`).
- **Evidence class** — [source-verified] for all code claims; [committed-artifact] for prompt intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partially | settings keys exposed but mislabeled as honored/ignored [source-verified] |
| Reachable | Partially | profile rate reachable; calibrated accessor unreachable (DRYER-003) |
| Executed | Pass | dry_batch executes [source-verified] |
| Effective | Partially | heat threshold real; fuel rate not calibrated (DRYER-003) |
| Observable + recoverable | Partially | provisional source published; no calibrated readout |
| Settled + durable | Partially | fee posts once; fuel gallons never settle (DRYER-003) |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

DRYER-003 (High), DRYER-006 (High), DRYER-009 (Medium), DRYER-014 (Low). See `findings-and-fixes.md`.
