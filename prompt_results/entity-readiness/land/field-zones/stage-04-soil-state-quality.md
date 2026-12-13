# Stage 4 - Soil state and quality

**Stage question:** Do per-zone soil truth and the field soil-quality helpers reach yield and the live 8,000¢/acre NAV adjustment for zoned ground?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (zone soils not rolled up - FZ-02) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Partial | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Soil creation and texture tables | `src/farmbench/engine/soil.ts#createSoil` (191-216), `#SOIL_NITROGEN_BASELINES` (103), `#SOIL_TEXTURES` (27), `#fieldCapacityMmForTexture` (265), `#wiltingPointMmForTexture` (270) | source-verified | confirmed |
| pH, nutrient sufficiency, lime and mass balance | `#phQualityFactor` (737), `#nutrientSufficiency` (798), `#applyLime` (719), `#nutrientMassBalance` (1001) | source-verified | confirmed |
| NAV soil-quality bucket is live: 8,000¢/ac, clamp 0.5..1.1, compaction/deep/stone | `src/farmbench/engine/scoring.ts#SOIL_QUALITY_CENTS_PER_ACRE` (429), `#environmentalQualityBreakdown` (603-661) | source-verified | confirmed |
| The NAV bucket reads `field.soil` only, never `field.zoneSoils` | `#environmentalQualityBreakdown` (614-617) | source-verified | **FZ-02** |
| Zone soil writes happen on zone irrigation and E-kernel spray commits | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (`irrigate_run` 1470-1516; `writeZonePlots` 1520-1590) | source-verified | confirmed |
| Zone plots read `zoneSoils[zoneId] ?? field.soil` | `#toZonePlots` (1518-1537) | source-verified | confirmed |
| The intended acres-weighted soil roll-up exists but has no caller | `src/farmbench/engine/field-zones.ts#rollupSoilWeighted` (196-240) | source-verified | **FZ-02** |
| Zone histories and soil maps are bounded/validated | `src/farmbench/engine/state/invariants-extra.ts` (2150-2200) | source-verified | confirmed |

## Trace

Zone commit seeds `zoneSoils` from the field mean → zone irrigation/spray updates one zone's soil → `toZonePlots` uses it for the E kernels → `writeZonePlots` persists it. The field-level agronomy flux keeps updating `field.soil`; nothing merges the two, and NAV prices only `field.soil`.

## Gaps

- **FZ-02:** per-zone soil divergence is operational-only; `rollupSoilWeighted` is dead and the NAV bucket never sees zone soils.
