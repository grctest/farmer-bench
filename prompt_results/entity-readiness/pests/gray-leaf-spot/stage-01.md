# Stage 1 — Identity and profile

**Result: fully functional.** Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Class | Pass |
|---|---|---|---|
| Exposed | `pests.ts#PEST_PROFILES.gray_leaf_spot` is one key in one frozen profile table; `scout_field` registered once at `tools/registry/field-work.ts:699`, `get_field_status` at `tools/registry/observability.ts:498`; `TOOL_BY_NAME` throws on duplicates (`tools/registry.ts:908-916`); `providerVisibleTools` admits non-placeholder tools (`:968-970`). | source-verified | yes |
| Reachable | `scout_field` phase `'*'` (`field-work.ts:702`); `availableToolsForState` applies phase/domain gates only, no pest-specific hidden seam. `pestProfileForCrop` (`field-work-advisory.ts:97-113`) delegates to `profileForCropState` with `includeProvisional:true`. | source-verified | yes |
| Executed | Handler `field-work.ts:705+` resolves `stand.cropId` → `pestProfileForCrop` (`:763`) → `profileForCropState` (`pests.ts:517-564`), which filters `cropIds` and `susceptibleStages`. | source-verified | yes |
| Effective | Scouting publishes `treatment.profileId` / economic threshold derived from the profile (`info-economy.ts:729-757`, `field-work.ts:824-840`); host crop and stage gate pressure (`agronomy.ts:974-996`). | source-verified | yes |
| Observable/recoverable | `get_field_status` publishes `leafWetnessHours`, `infectionPressure`, `cropId`, `stage` (`observability.ts:685-686`); `NO_CROP` / `UNKNOWN_FIELD` / `ZONE_NOT_FOUND` are specific. | source-verified | yes |
| Settled/durable | Profile identity is stored as `field.cropQuality.settledPestProfileId` and reused by harvest (`crop-completion-harvest.ts:1353-1356`, `:1203-1206`). | source-verified | yes |
| Repeatable/economical | Pure profile table, deterministic insertion-order tie-break (`pests.ts:558-563`); replay-stable. | source-verified | yes |

## Complete trace

- **Public tool / action / schema:** `scout_field` (`action:'scout'`, phase `'*'`,
  `field_work`) accepts `fieldId`/`field_id`, optional `zoneId`/`zone_id`;
  `get_field_status` (read-only) accepts `fieldId`. Provider schemas are the
  generated fallback view (`tools/registry.ts#exportToolSchemas`,
  `input-schema-fallbacks.ts#fallbackArgKeysFor`); no handler action is excluded
  from the advertised key set for these two tools.
- **Registration / availability predicate:** `TOOL_REGISTRY` assembled from
  domain arrays and sorted; duplicate names rejected at module load
  (`registry.ts:908-916`); `providerVisibleTools()` filters placeholders
  (`:968-970`); `availableToolsForState` applies `isToolAvailableInPhase` plus
  domain/state gates. Neither tool is a placeholder or shadow registration.
- **Handler:** `field-work.ts:705-840`; `pestProfileForCrop` →
  `profileForCropState` (`pests.ts:517-564`).
- **Engine mutation:** `info-economy.ts#scout_field` charges 1,500¢ + 25¢/acre
  and appends to `info.scoutingHistory` and `field.scoutingHistory`
  (`:759-777`); identity itself is read-only.
- **Scheduler / Night caller:** none for identity; the profile is consumed by
  the per-tick agronomy pass (stage 4).
- **Persisted state / invariants:** `field.cropStand.cropId`, `stage`,
  `field.cropQuality.settledPestProfileId`; `assertFieldChemicalState`
  (`state/invariants.ts:701-719`) bounds resistance derived from those orders.
- **Observation / alert:** `pestProfileDisclosure`
  (`observe-alerts.ts#pestProfileDisclosure`) labels provisional profiles; GLS
  is non-provisional, so no provisional label appears.
- **Ledger / NAV settlement:** none at identity stage; the profile prices later
  settlement (stage 6) and the spray charge (stage 5).
- **Exact source symbol:** `src/farmbench/engine/pests.ts#PEST_PROFILES.gray_leaf_spot`
  (lines 382–396).
- **Evidence class:** source-verified (no runtime probe).

## Findings

None that block this stage. GLS-07 (Low, plan-derived magnitudes) is carried in
[findings-and-fixes.md](findings-and-fixes.md) for disclosure only: the profile
is intentionally non-provisional (a published extension-service magnitude), so
it must not be tagged `provisional` — doing so would exclude it from settlement
via `profileForCropState` (`pests.ts:547-549`).
