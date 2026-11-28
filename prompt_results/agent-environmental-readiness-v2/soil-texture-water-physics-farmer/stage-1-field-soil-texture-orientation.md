# Stage 1 — Field soil texture orientation

The agent must see each field's texture and its derived water properties.

**Design intent:** `lat.md/crops.md#Soil` documents texture-derived field capacity, wilting point, infiltration and hydraulic conductivity; `lat.md/tool-domains.md#Schema fallbacks` requires enabling tools.

**What works (source-verified):** `createSoil` (`soil.ts:189-215`) seeds `fieldCapacityMm`, `wiltingPointMm`, saturation and N pools from texture; `fieldCapacityMmForTexture`, `wiltingPointMmForTexture`, `hydraulicConductivityMmPerHour` and `infiltrationCapacityMm` (`soil.ts:263-297`) are real. `buildObservation` publishes `soilTexture`, `fieldCapacityMm`, `wiltingPointMm`, `hydraulicConductivityMmPerHour` and `infiltrationCapacityMmPerHour` (`observe-views.ts:1890-1906`), and `get_soil_report` is the enabling read.

**What is broken (source-verified, Medium):** these observation fields carry no `evidenceStatus` even though parts of the docs call the texture model provisional; the MRTN band tool does attach `evidenceStatus: 'provisional'` (`tools/registry/observe.ts:820`), so labeling is inconsistent (F-2).

**Verdict:** properties are real and visible; provenance labeling is missing.
