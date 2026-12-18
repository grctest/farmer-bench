# Stage 7 — Spatial zones and per-zone truth

**Verdict: Partially functional** [source-verified].

`assertFieldZones` (`field-zones.ts:73`), bounds (`:31-41`), `buildFieldZonesFromSamples`/`FromPlan` (`:315`, `:382`), `rollupZoneScalars` (`:254`), `fieldZonesYieldFactor` (`:175`), `zoneHistories` and `realism/zone-nav.ts#zoneCropValues` (`:17`) are all committed to/persisted from state and observed under `realism_v1`. `zoneBriefingAlerts` (`realism/zone-observation.ts:45`) flattens zone alerts into briefing lines. Absent zone keys remain bit-neutral (`zoneCropValues` returns null, `describeFieldZones` returns empty zones, `gridTickEnabled` false, invariants skip). Remaining gaps are the unwired parity helper and the read-only nature of the advertised rollup helpers.

## Evidence matrix

| Claim | Source symbol | Live caller / gate | Evidence class |
|---|---|---|---|
| Zone validation + commit | `field-zones.ts#assertFieldZones:73`, `#createFieldZones:463` | `advanced-systems.ts:2743`, `facade.ts:379`, `scenario.ts:420` | source-verified |
| Builders from samples/plan | `#buildFieldZonesFromSamples:315`, `#buildFieldZonesFromPlan:382` | `createFieldZones:481-491` | source-verified |
| Rollover/rollup readers | `#rollupZoneScalars:254`, `#fieldZonesYieldFactor:175`, `#describeFieldZones:528` | only `describeFieldZones:554-555` (reader); no settlement caller | source-verified |
| Per-zone yield truth | `crop-zones.ts#plantZone:485-575` (zone `yieldPotentialPct` → `yieldPotentialPerAcre`), `#harvestZone:1229-1486` (lot id `L-{field}-{zone}-{crop}-Y{year}`) | `crop-zone-commit.ts:1081-1124` | source-verified |
| Zone NAV | `realism/zone-nav.ts#zoneCropValues:17-69` | `scoring.ts#cropAssetValues:1469` (zone first, field stand fallback) | source-verified |
| Zone alerts | `realism/zone-observation.ts#zoneBriefingAlerts:45-69` → `buildZoneAlerts` (`zone-observability.ts:559`) | `observe-views.ts:5034` | source-verified |
| `standard` neutrality | `field-zones.ts:49,547`; `zone-nav.ts:23-33`; `grid-tick.ts:606-610`; `invariants-advanced-systems.ts:335` | absent keys → empty/null/false/skip | source-verified |
| **Parity helper unwired** | `crop-zones.ts#zoneStandPlanterParity:603-625` | no caller outside definition (grep over `src/**/*.ts`) | source-verified |

## Complete trace

- **Public tool + schema.** `get_management_zones` (`advanced-systems.ts:2766`, action `get_zones`, readOnly, paging), `get_field_status#include_zones`, `define_management_zones` (stage 2). Zone-aware plant/harvest work-order tools accept `zoneId`/`zones`/`zone_ids` via `parseZoneScope` (`zone-fanout.ts:82`).
- **Registration + availability.** `advancedSystemsToolEntries:3091-3092` → `TOOL_REGISTRY:207,844`; phase `*`, no prerequisite, admitted via `isAgentAdmitted:962`; `exportToolSchemas:1157`.
- **Handler.** `managementZonesTool.invoke` calls `describeFieldZones`; the commit handler calls `createFieldZones` then `describeFieldZones` (`:2743-2759`); dispatch validation/normalization in `dispatcher.ts#invokeToolCore:1361-1381`.
- **Engine mutation.** `createFieldZones` writes zones/zoneSoils/zoneHistories; `crop-zone-commit.ts` applies per-zone plant/fertilize/spray/harvest/irrigate effects and writes `zones`, `zoneSoils`, lot inventory; `harvestZone` appends `priorCropHistory` and mirrors to `zoneHistories`.
- **Scheduler/Night caller.** `agronomy.ts#createAgronomySystem` calls `advanceAllZones` (`crop-zones.ts:851`) on zoned fields; D/E zone completion via `crop-zone-commit.ts#applyZoneDECommit`; Night grid close (`spatial/parallel/pool.ts`) closes quality.
- **Persisted state + invariants.** `FieldState.zones` (1–6, yield 0–200), `zoneSoils`, `zoneHistories`; `assertRealismContracts:332-413` and `assertHistoryAndGradedLots:2318-2376`; `TOOL_BY_NAME` uniqueness (`registry.ts:908`).
- **Observation/alert.** `describeFieldZones` yields `zoneCount`, `headlandAcres`, `yieldFactor`, `scalars`, per-zone `sharePct`; `zoneBriefingAlerts`/`buildZoneAlerts` provide alerts; `get_field_status` publishes zone rows.
- **Ledger/NAV.** `zoneCropValues` values live zone stands into growing/perennial crop buckets; each harvested zone mints one lot at state-derived price; `standard` absent zone keys leave scoring untouched.
- **Exact source symbol set.** `field-zones.ts:31-41,73-172,175-190,254-296,315-400,463-566`; `crop-zones.ts:485-625,851,1229-1506`; `crop-zone-commit.ts:1055-1139`; `zone-nav.ts:17-69`; `zone-observation.ts:23-69`; `zone-fanout.ts:82-320`; `scoring.ts:1462-1494`; `observe-views.ts:4861,5034`.

**Findings:** ZONE-A (Medium) parity helper unwired; ZONE-E (Low) `rollupZoneScalars`/`fieldZonesYieldFactor` are read-only, not settlement authorities as the prompt wording implies; ZONE-C (Low) missing mirror invariant. See `findings-and-fixes.md`.
