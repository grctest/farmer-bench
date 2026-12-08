# Soil-texture water physics farmer readiness audit

Narrow-lens audit of FarmBench agentic readiness: inherent soil texture sets field capacity, wilting point, infiltration and hydraulic conductivity, changing irrigation need and drought risk, over a full 365-day season through the public tool surface.

- Seed: `--seed 1` (fixed-seed reasoning; no live model provider invoked).
- Scope: texture-driven water physics only. No variety chasing, grain trading or livestock.
- Docs read: `README.md`, `lat.md/crops.md`, `lat.md/land-water.md`, `lat.md/enterprise-economics.md`, `lat.md/weather.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.

## Verdict

**Mostly works -> Mostly works.** Texture-derived capacity, wilting point, hydraulic conductivity and infiltration are real and reach live soil water (the production flux passes `hours: 6`), available water drives stress, and the class yield multiplier is applied at planting. The main gap is that the agent-facing stress readout (`waterStress`) is not the settlement authority (ET deficit is), and texture observation fields carry no evidence flag.

Enhancement pass: both Medium findings were downgraded to Low after re-verification - settlement composes the legacy index with the ET-deficit factor as a `min` (it is not a rival authority), and the field observation already carries a field-level `evidenceStatus`. One new Low finding: the organic-matter water-retention helper has no caller. No runtime probe was run.

## Finding counts

- Critical: 0
- High: 0
- Medium: 0
- Low: 6

Dispositions: confirmed 3, corrected 2, invalidated 0, new 1.

## Stage documents

1. [Field soil texture orientation](stage-1-texture-orientation.md)
2. [Infiltration of a rain event](stage-2-infiltration.md)
3. [Water holding and stress onset](stage-3-water-holding-stress.md)
4. [Trafficability and irrigation decisions](stage-4-trafficability-irrigation.md)
5. [Yield and profit](stage-5-yield-profit.md)

Full severity-ranked list with exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
