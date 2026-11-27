# Stage 1 — Identity, catalog and discovery (`sorghum`)

Gate result: **Partially functional**. The crop resolves end to end with unique parameters (70,000 seeds/ac, 10/38/1300 GDD, 110 bu/ac, 450¢/bu), but `get_crop_guide` does not publish the catalog window, and the defining "no water-stress Ky" behaviour is an implicit fallback with no telemetry.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Class | Gates |
|---|---|---|---|
| Catalog ID/name `sorghum` / `Sorghum (millet)` | `src/farmbench/catalog/data/crops/sorghum.json:2-3` | source-verified | Exposed |
| `CROP_IDS` closed union includes `sorghum` | `src/farmbench/catalog/schemas.ts:49` | source-verified | Exposed |
| `loadCropCatalog` loads the JSON bundle; `findCropDefinition` resolves by id | `src/farmbench/catalog/crops.ts:10`, `:165` | source-verified | Exposed, Reachable |
| `seedPopulationForCrop` → 70,000 planted seeds/ac, 0.85 final stand (59,500), accepted in 40k–150k band | `src/farmbench/catalog/seed-populations.ts:207-243`, band `:141-145`, rate `sorghum.json:33-39` | source-verified | Effective |
| GDD basis 10/38/1300, season, no vernalization | `sorghum.json:4-10`; `assertCanonicalGddUnits` `src/farmbench/catalog/crops.ts:54-88` | source-verified | Effective |
| 110 bu/ac ceiling and 450¢/bu spot are crop-specific (corn 1425 / 460) | `sorghum.json:59-68`; `corn.json:6,59-67` | source-verified | Effective |
| `WATER_STRESS_KY` has **no** sorghum key; `waterStressCropIdFor('sorghum')` → `undefined` | `src/farmbench/engine/yield.ts:190-221` | source-verified | Effective, Observable |
| Live fallback returns legacy `1 - waterStress(soil)` with **no** ET/Ky overlay; corn gets `min(legacy, etDeficitYieldFactor(...Ky...))` | `src/farmbench/engine/agronomy.ts:114-139`, call site `:1238-1249` | source-verified | Effective |
| Sorghum telemetry `waterStressKyStage`/`etDeficitFactor` is never emitted (`kyStage === undefined`) | `src/farmbench/engine/agronomy.ts:1250-1254,1280-1282` | source-verified | Observable |
| `get_crop_guide` exposes GDD target (1300) but a generic bulletin, not the catalog window/stages/forecast; stages omit `boot` | `src/farmbench/tools/registry/observability.ts:774-879`, `src/farmbench/engine/crop-zones.ts:120` | source-verified | Observable |
| `get_field_status` exposes soil/stand/trafficability/flowering day/field history (no computed water/N stress factor or next enabling tool) | `src/farmbench/tools/registry/observability.ts:182-338` | source-verified | Observable |
| No sorghum variety in engine or catalog variety tables | `src/farmbench/engine/varieties.ts:29-98`, `src/farmbench/catalog/data/varieties/varieties.json`, `varietiesForCrop` `:100` | source-verified | Reachable, Observable |
| Flags `stubble_crop`/`storage_sensitive` validated but never read by engine | `sorghum.json:72`, `src/farmbench/catalog/schemas.ts:221-223` | source-verified | Effective |

## Full trace

1. **Public tool/action and exact schema.** `get_crop_guide` (`name`, `domain: 'observe'`, `action: 'get_crop_guide'`, `phase: '*'`, `invoke` at `observability.ts:774-879`) accepts `crop`/`cropId`/`crop_id` via `stringArgAny` with default `'corn'` (`:785`). `get_field_status` (`observability.ts:182-...`) accepts `field_ids[]`/`fieldIds`/`fieldId`, `cursor`, `limit`, `include_zones`. No per-crop enum restricts the crop argument; the catalog union is enforced at catalog-load and at planting (`CROP_IDS`, `schemas.ts:49`).
2. **Registration/availability predicate.** Both tools appear once in `TOOL_REGISTRY` (grep: one file each); `phase: '*'` → `toolsForPhase`/`availableToolsForState` (`src/farmbench/tools/registry.ts:481-517`) admit them in every phase and state; no prerequisite/placeholder gating.
3. **Handler.** `getCropGuide.invoke` reads `ZONE_GDD_TARGETS[crop] ?? null` (`observability.ts:787`; sorghum = 1300 at `crop-zones.ts:120`) and returns a fixed bulletin; `getFieldStatus.invoke` maps fields to the row shape at `observability.ts:250-338`.
4. **Engine mutation.** None — both are reads.
5. **Scheduler/Night caller.** None (observation tools).
6. **Persisted state + invariants.** Reads `FarmState.fields[].cropStand`, `.soil`, `.fieldHistory` unchanged; no mutation, so `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:89`) is not newly invoked here.
7. **Observation/alert.** `buildObservation` (`src/farmbench/engine/observe.ts`) publishes stage/telemetry; for sorghum the Ky telemetry fields are null (agronomy.ts:1280-1282).
8. **Ledger/NAV settlement.** None at discovery; downstream crop valuation uses `growingCropValueCents` (`src/farmbench/engine/crop-valuation.ts`, `scoring.ts:23`).
9. **Exact symbols.** `crops.ts#loadCropCatalog`, `crops.ts#findCropDefinition`, `schemas.ts#CROP_IDS`, `seed-populations.ts#seedPopulationForCrop`, `varieties.ts#varietiesForCrop`, `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`, `yield.ts#WATER_STRESS_KY`, `yield.ts#waterStressCropIdFor`, `agronomy.ts#etWaterQualityFactor`, `observability.ts#getCropGuide`, `observability.ts#getFieldStatus` — all source-verified.

## Gate assessment

- **Exposed:** pass — one registry entry each, provider-visible (`providerVisibleTools`, `registry.ts:520-522`), exported schema via `exportToolSchemas` (`:586-609`).
- **Reachable:** pass for discovery; partial for variety/programme (no sorghum entries).
- **Executed:** pass — handlers are direct reads on the dispatcher path.
- **Effective:** partial — catalog values are unique, but the drought-hedge curve is a generic fallback rather than a published sorghum curve.
- **Observable/recoverable:** partial — GDD target and raw field state are visible; catalog window, computed stress factors, next enabling tool and Ky telemetry are not.
- **Settled/durable:** pass (no state written by discovery).
- **Repeatable/economical:** pass for reads; economic value not verifiable (no runtime probe).

Stage verdict: **Partially functional** — identity resolves; drought-hedge discovery and observability are incomplete. Findings F-01, F-08, F-10.
