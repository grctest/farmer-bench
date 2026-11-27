# Flood waterlogging farmer — agentic-readiness audit (batch-004, source-first)

**Overall verdict: MOSTLY READY.** Prolonged rain ponds fields, tile drainage removes water and reopens work, flood playbooks are exposed as real cost-posting tools, and drowned stands are settled as failed with a replant recommendation. Weak points: pond-depth observation is derived from a static WFPS proxy when no drainage record exists, the flood event's `major_flood` calibrated band lives in an uncalled extremes table, and no fixed-seed season proves drainage/fast response pays.

**Lens:** prolonged rain → ponding → blocked fieldwork → drainage/incident recovery → replant/write-off; 365-day fixed seed, public tool surface. No live model provider invoked. All claims are **source-verified**; **no runtime probe was run**.

## Stage documents

1. [Drainage and trafficability orientation](stage-1-drainage-and-trafficability-orientation.md)
2. [Rainfall ponding](stage-2-rainfall-ponding.md)
3. [Tile drainage relief and field reopening](stage-3-tile-drainage-relief-and-field-reopening.md)
4. [Flood incident playbook response](stage-4-flood-incident-playbook-response.md)
5. [Replant or write-off](stage-5-replant-or-write-off.md)
6. [Profit](stage-6-profit.md)
7. [Findings and fixes](findings-and-fixes.md)

## Design docs read

`lat.md/land-water.md` (Drainage), `lat.md/weather.md` (Daily weather, Field weather, Work windows), `lat.md/environmental-systems.md`, `lat.md/crops.md` (Crop development, Yield and harvest), `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source anchors

- `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm`:199, `#tileDrainageForSoilWater`:216, `#pondDepthMmForField`:261, `#drainedWaterloggingFactor`:279, `#tileReopensField`:373, `#waterwaySedimentLossKgHa`:601.
- `src/farmbench/engine/soil.ts#isTrafficable`:630, `#soilTrafficabilityReason`:462, `#waterFilledPoreSpace`:351, `#pondingMmFromRunoff`:382.
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`:68 — tile `:257-272`, runoff/pond `:297-334`.
- `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS`:29 (flood `:40-53`), `#respondToIncident`:318; tools in `tools/registry/emergency-response.ts:22, 46`.
- `src/farmbench/engine/agronomy.ts` — trafficability `:955-970`, drown kill `:1360-1367`, waterlogging quality `:1241-1255`.
- `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES`:15 (flood `:26`); `calibrated-weather.ts#CALIBRATED_EXTREMES`:283 (major_flood `:295-304`).

## What works
Ponding, drainage and flood playbooks all mutate real state; drowned stands fail and carry a replant recommendation.

## What is broken or missing
Undrained pond-depth observation is a static WFPS proxy; the flood event's calibrated `major_flood` severity band is not wired to settlement; no profitability proof.
