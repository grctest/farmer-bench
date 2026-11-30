# Stage 04 — Soil state and quality

**Stage verdict:** Functional (**source-verified**); economics not probed.

| Claim | Source | Evidence |
| --- | --- | --- |
| `createSoil`, `SOIL_NITROGEN_BASELINES`, `SOIL_TEXTURES`, field capacity / wilting point | `engine/soil.ts` | source-verified |
| `phQualityFactor`, `nutrientSufficiency` reach biological yield | `agronomy.ts:1490-1492` (nutrient/thermal quality) | source-verified |
| Soil quality NAV adjustment | `scoring.ts` NAV bucket; `observability.ts:535` publishes `soilClass` | source-verified |
| Compaction/deep/stone write-downs | `engine/scoring.ts` soil-quality path | source-verified |

**Trace:** `FieldState.soil` → `agronomy.ts` daily stand update → `managementQuality`/`nutrientQuality` → yield → lot → ledger → `computeNav`. `get_field_status` discloses `soilClass` and parcel features, resolving the dated omission claim.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `soil.ts#slopePctForField / #coverFractionForField / #runoffForField / #nitrateLeachingKgHa`, `water-rights.ts#withFieldSetbacks`. No dispatcher probe, live provider, `bun test` or full suite was run.
