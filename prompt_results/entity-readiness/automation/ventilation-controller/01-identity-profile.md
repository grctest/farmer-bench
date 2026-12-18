# Stage 1: Identity and profile

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `ventilation_controller` is one of nine entries in `AUTOMATION_ASSET_KINDS`, with one profile row and one derived kW row. |
| Reachable | PASS | `isAutomationAssetKind` admits it and `buy_automation` is always provider-visible in M/A/E (`operations.ts#operationsToolEntries (buy_automation)`, order 76). |
| Executed | PASS | The profile row is the only source for the price, power, labour and rule kind used by the buy path and the Night loop. |
| Effective | PASS | Every published number is profile-derived; no caller value reaches the purchase. |
| Observable and recoverable | PASS | `get_automation_status` publishes `profiles`, per-asset condition/service state and `totalLoadKw`. |
| Settled and durable | PASS | The asset record is persisted on `ExtendedSystemsState.automationAssets` and capped by an invariant. |
| Repeatable and economical | NOT VERIFIED | Economics are in stage 12; no season was run. |

## Trace

| Link | Exact source |
|---|---|
| Public tool/action | `buy_automation` (`src/farmbench/tools/registry/operations.ts`, order 76, phase `M/A/E`); `get_automation_status` (order 78, phase `*`); `set_automation` (order 59.5, phase `M/A/E`) |
| Exported schema | Generated fallback for `buy_automation`: `action`, `assetKind`, `kind`, `linkedId` (`src/farmbench/tools/input-schema-fallbacks.json` -> `TOOL_ARG_KEYS_BY_NAME`); `get_automation_status`: `action` only |
| Registration | `operationsToolEntries` -> `TOOL_REGISTRY`; `TOOL_BY_NAME` throws on a duplicate at module load |
| Availability predicate | No `available`/`prerequisite` gate on these entries, so they are admitted in every phase they declare (`availableToolsForState`) |
| Handler | `operations.ts#operationsToolEntries -> buy_automation invoke` -> `isAutomationAssetKind` -> `buyAutomationAsset` |
| Engine mutation | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (purchase/install) |
| Night/scheduler caller | none for purchase (agent action); the asset is then read by `automation.ts#runNightAutomations` |
| Persisted state | `extendedSystems.automationAssets.assets[]` of `AutomationAssetState` (`id`, `kind`, optional `linkedId`, install stamps, `conditionPct`, optional `lastMaintenanceYearIndex`) |
| Invariant | `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` (cap, kind, condition bounds), reached from `invariants.ts#assertStateInvariants` |
| Observation/alert | `operations.ts#operationsToolEntries (get_automation_status)`; `observe-views.ts#projectAutomationView` in `buildObservation().infrastructure.automation` |
| Ledger/NAV | buy posts `equipment` debit / `cash` credit; NAV prices the asset in the `automationAssets` bucket (`scoring.ts#automationCapitalCents`) |
| Evidence class | source-verified |

## Entity-specific checks

- **Kind loaded.** `AUTOMATION_ASSET_KINDS` contains `ventilation_controller` (`automation-profiles.ts`, lines 6-16). `AUTOMATION_POWER_KW` is derived from the profile rows, so the 4 kW figure has one authority (`automation-profiles.ts#AUTOMATION_POWER_KW`, lines 189-198).
- **Profile numbers.** `AUTOMATION_ASSET_PROFILES.ventilation_controller` (lines 95-105) is exactly: `capitalCents: 1_800_000`, `annualMaintenanceCents: 120_000`, `powerKw: 4`, `hoursSavedPerDay: 0.75`, `labourHoursStillRequiredPerDay: 0.25`, `minScale: 40`, `scaleBasis: 'head'`, `ruleKind: 'frost_heater'`, label `Ventilation controller`. No `targetSpeciesIds` and no `needsPivot`, so any livestock head qualifies.
- **Record cap.** `MAX_AUTOMATION_ASSETS = 20` (`automation-assets.ts`, line 58) and the same bound is enforced by `assertLeverageState`.
- **Scale source.** `scaleFor(state, 'head')` sums `Math.max(0, herd.head)` over `state.livestock` (`automation-assets.ts`, lines 78-108); `scaleForAsset` narrows by species/pivot/linked id only when the profile declares it (lines 116-138). The value is computed from persisted state, never from the caller.
- **Status surface.** `get_automation_status` returns each asset spread with `wornOut`, `serviceDue` (`conditionPct <= 10`) and `enablingTool`, plus `profiles`, `totalLoadKw: automationLoadKw(state)`, `backupCapacityKw`, `loadWithinBackup`, `labour: automationLabourHoursForState(state)`, `service` and `conditionAlerts`.
- **Caller-supplied values.** The `buy_automation` handler reads only `assetKind`/`kind` and `linkedId`; any caller price/cost key is never read. `buyAutomationAsset` prices only from `AUTOMATION_ASSET_PROFILES[kind]`.

## Findings

No stage-specific finding. The weak `linkedId` validation is recorded in stage 2 notes; the scale-vs-effect targeting mismatch is F-VC-11 (stage 8).

Back to the [pack index](README.md).
