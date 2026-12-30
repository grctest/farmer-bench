# 01 — Identity and profile

## Scope verdict

**Fully functional (source-verified).** The `generator_auto_transfer` profile
loads the exact published numbers; every number is profile-derived, not
caller-supplied.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Kind registered | Pass | source-verified | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS` (line 6) |
| Profile loads | Pass | source-verified | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES` (line 58) |
| Asset cap 20 | Pass | source-verified | `src/farmbench/engine/automation-assets.ts#MAX_AUTOMATION_ASSETS` (line 63) |
| Scale from persisted state | Pass | source-verified | `src/farmbench/engine/automation-assets.ts#scaleFor` (line 83), `#scaleForAsset` (line 121) |
| Status exposes condition/service/load | Pass | source-verified | `src/farmbench/tools/registry/operations.ts#get_automation_status` (line 940) |
| Numbers not caller-supplied | Pass | source-verified | `buy_automation` handler reads only `assetKind`/`kind`/`linkedId` |

## Trace

- **Public tool:** `get_automation_status` — domain `operations`, action
  `get_automation_status`, phase `*`. Registered once at
  `src/farmbench/tools/registry/operations.ts` line 940. No `available`
  predicate and no `prerequisite`; it is admitted by
  `providerVisibleTools`/`availableToolsForState`
  (`src/farmbench/tools/registry.ts` lines 1006/1092) and exported by
  `exportToolSchemas` (line 1208).
- **Schema:** generated from `TOOL_ARG_KEYS_BY_NAME`; the recorded tool keys are
  `["action"]` only (`src/farmbench/tools/input-schema-fallbacks.json`). It is a
  read-only tool, so no mutation argument exists.
- **Handler:** reads `state.extendedSystems.automationAssets.assets`, the power
  seam and the profile table; returns `profiles`, `assets` (with `conditionPct`,
  `wornOut`, `serviceDue`, `enablingTool`), `ruleAssets`, `assetEffects`,
  `exchange`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`,
  `backupCoversLoad`, `labour`, `service` and `conditionAlerts`.
- **Engine mutation:** none (read-only). **Night caller:** none for this stage.
- **Persisted state:** `extendedSystems.automationAssets.assets`
  (`AutomationAssetState`), `extendedSystems.power`, `automation.rules`.
- **Invariants:** `assertLeverageState` validates the asset cap (20), kind,
  `conditionPct` 0..100, install day/year, and `lastMaintenanceYearIndex`
  (`src/farmbench/engine/state/invariants-extra.ts` line 393, called from
  `assertStateInvariants` via `src/farmbench/engine/state/invariants.ts`
  line 156).
- **Observation/alert:** direct status data plus `automationServiceObservation`,
  `automationAssetConditionAlerts`.
- **Ledger/NAV:** no posting here; the readout feeds
  `scoring#automationCapitalCents`.

### Profile row (source-verified)

`AUTOMATION_ASSET_PROFILES.generator_auto_transfer`

| Field | Value |
|---|---|
| `label` | `Generator with automatic transfer` |
| `capitalCents` | 2,800,000 |
| `annualMaintenanceCents` | 160,000 |
| `powerKw` | 0 |
| `hoursSavedPerDay` | 0 |
| `labourHoursStillRequiredPerDay` | 0.1 |
| `minScale` | 0 |
| `scaleBasis` | `'acres'` |
| `ruleKind` | `'security'` |
| `generationKw` | 20 |
| `fuelReserveL` | 200 |

`AUTOMATION_POWER_KW` is derived from the same table (`automation-profiles.ts`
line 187), so there is no second literal power table.

## Scale derivation

`scaleFor(state, basis, filter)` sums `herd.head` or `field.acres` from persisted
state, applying optional herd/field predicates and an optional `onlyId`.
`scaleForAsset` applies the profile's `targetSpeciesIds` and `needsPivot` and
passes `linkedId` as `onlyId`. For `generator_auto_transfer` the basis is
`acres` with `minScale: 0`, so the gate is a pass for any real field acreage
(and even for 0 acres), while still computed from state rather than a caller
argument.

## Notes

- `get_automation_status` returns the profile table plus per-asset state, so a
  caller cannot forge the displayed cost, load or threshold.
- **Finding F-04 (Low)** originates in the purchase handler, not this stage: a
  caller `linkedId` passed to `buy_automation` is stored on this farm-wide kind
  even though the profile does not use it.
