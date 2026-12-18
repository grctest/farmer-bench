# Stage 1 — Identity and profile

**Result: fully functional** (technical). Evidence class: **source-verified**. Persona seed `1`, `realism_v1`, `standard` opening, 365-day horizon; no runtime probe.

## Gate matrix

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | One registry entry for `scout_field` (domain `field_work`, phase `*`) and `spray_field` (phase `M/A/E`), no placeholder flags; profile is a single `PEST_PROFILES` key. |
| Reachable | Pass | No `available`/`prerequisite` predicate on either tool; `field_work` domain present in standard opening; dispatcher admits via `isAgentAdmitted`. |
| Executed | Pass | `scout_field.invoke` resolves profile via `pestProfileForCrop`; handler persists a scouting entry. |
| Effective | Pass | The selected profile drives the persisted treatment decision and the advisory economics block. |
| Observable/recoverable | Pass | `epidemiology.profileId`, `profileName`, `actionThreshold`, `economicThreshold` returned; `UNKNOWN_FIELD`/`NO_CROP`/`ZONE_NOT_FOUND` refusals are specific. |
| Settled/durable | Pass | `scoutingHistory` capped at 12 entries; profile choice is state-derived at settlement, not stored from caller. |
| Repeatable/economical | Pass | Deterministic insertion-order tie-break; no caller id injection. |

## Evidence matrix

| Claim | Exact symbol / location | Evidence class |
|---|---|---|
| Profile exists with the specified magnitudes | `src/farmbench/engine/pests.ts#PEST_PROFILES.potato_late_blight` (`:427–441`): `cropIds:['potato']`, `baseTempC:7.2`, `upperTempC:29`, `degreeDayThreshold:320`, `leafWetnessThresholdHours:10`, `treatmentCostCentsPerAcre:4200`, `treatmentEfficacy:0.7`, `maxYieldLossPct:0.5`, `actionThreshold:0.15`, stages `vegetative|flowering|grain_fill` | source-verified |
| Provisional PVY/blackleg entries are appended after blight | `pests.ts#PEST_PROFILES.potato_pvy` (`:445`), `#potato_blackleg` (`:460`), both `provisional: true` (`:458`, `:474`) | source-verified |
| Single profile-selection authority, deterministic first match | `pests.ts#profileForCropState` (`:517–564`): iterates `Object.values(PEST_PROFILES)`, skips non-host crops (`:541`), skips provisional unless `includeProvisional` (`:547`), stage gate (`:550`), strict `>` comparison keeps the earlier insertion on ties (`:558`) | source-verified |
| Advisory scouting resolves the same authority | `src/farmbench/tools/registry/field-work-advisory.ts#pestProfileForCrop` (`:97–113`) delegates to `profileForCropState` with `includeProvisional: true` | source-verified |
| Settlement resolves the same authority with provisional excluded | `crop-completion-harvest.ts#1348` and `crop-zones.ts#1915–1924` call `profileForCropState` with `persistedProfileId`/`stage` and no provisional flag | source-verified |
| Provider schema admits scouting keys | `input-schema-fallbacks.json#tools.scout_field` includes `fieldId`, `field_id`, `zoneId`, `zone_id`; `input-schema-fallbacks.ts#fallbackArgKeysFor` (`:1401`) merges `COMMON_TOOL_ARG_KEYS` | source-verified |

## Complete trace

- **Public tool / action and schema:** `scout_field` (`field-work.ts#699`, `action:'scout'`, `phase:'*'`, no hand-written `inputSchema` → generated closed schema from `fallbackArgKeysFor('scout_field')`). `spray_field` (`field-work.ts#370`, `action:'spray'`, `phase:'M/A/E'`, `schemaWithExtraArgs('spray_field','field_work',ZONE_SCOPE_PROPERTIES)` at `:377`).
- **Registration and availability predicate:** both are single entries in `tools/registry.ts#TOOL_REGISTRY`; `providerVisibleTools` (`:968`) filters via `isAgentAdmitted` (`:962`, excludes `placeholder === true` or `agentSafe === false`); `availableToolsForState` (`:1054`) applies phase (`toolsForPhase`, `:1037`) and optional `available`/`prerequisite` gates — neither has one, so both are reachable in a standard potato run.
- **Handler and engine mutation:** `scout_field.invoke` (`:705`) resolves field/zone, computes `pestPressureComponents` (`:748`), calls `pestProfileForCrop` (`:763`), and persists `scoutingHistory` (`:942–955`). No crop mutation; this is a paid-cost-free field walk (the paid `scout_field_visit` is `info-economy.ts#infoEconomyToolEntries`).
- **Scheduler/Night caller:** settlement profile choice is recomputed at `crop-completion-harvest.ts#1348` from persisted `field.cropQuality.settledPestProfileId` where present and `stand.stage`; `agronomy.ts#1663–1678` rebuilds it each night from `pestPressureComponents`.
- **Persisted state and invariants:** `scoutingHistory` entries are idempotent per `SCOUT-<field>-<year>-<day>[-n]` prefix (`:902–915`) and bounded to 12 (`:951`); `blightPressure` is bounded 0..1 by `invariants-sensing-marketing-water.ts#153`.
- **Observation/alert:** `data.epidemiology` carries `profileId`, `profileName`, `kind`, `degreeDayShare`, `actionThreshold`, `economicThreshold`, `advisoryOnly:true` (`field-work-advisory.ts#257–287`); `pestObservationAlerts` (`pests.ts#735`) names the same profile id in `pest:threshold:<field>:<profile>` alerts.
- **Ledger/NAV settlement:** identity only; scouting writes no cash. The profile's 4,200¢/acre reaches the ledger through `agronomy.ts#weedCompletionCharges` → `#settleAgronomyCharges` at `:2213–2237`.
- **Exact source symbols:** `pests.ts#PEST_PROFILES`, `#profileForCropState`; `field-work-advisory.ts#pestProfileForCrop`; `field-work.ts#scout_field`, `#spray_field`; `registry.ts#providerVisibleTools`, `#availableToolsForState`.

## Resolved since prior audit

Prior report claimed first-match determinism but offered no profile-selection symbol. Current source centralises it in `pests.ts#profileForCropState`; the advisory path (`pestProfileForCrop`) and settlement path both delegate to it, so the stale "scouting sorts by id while settlement uses insertion order" divergence is resolved.

## Findings

None for this stage. PLB-03 (Low) records that the magnitudes remain provisional and unlabelled in readouts.
