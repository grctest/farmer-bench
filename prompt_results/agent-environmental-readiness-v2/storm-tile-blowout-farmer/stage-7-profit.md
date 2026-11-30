# Stage 7 — Profit

Question: does a fixed-seed 365-day year make drainage repairs consequential, or is blowout advisory-only?

## Design intent

`lat.md/agent-readiness.md` / `lat.md/validity.md` define the counterfactual lenses that price a stewardship seam; `lat.md/season-workflows.md` defines the 365-day horizon.

## What works (source-verified + committed-artifact)

- Within a season, blowout → capacity loss → fieldwork drag → priced repair is live (stages 3-5), and sediment now debits soil nightly (stage 6). Cash and NAV therefore move with drainage decisions inside a run.
- Other environmental lenses use `days: 365` in `scenario-library.ts` (`:81-257`), showing the intended horizon.

## What is broken / missing for an AI agent

- **F-01:** this lens is registered as `soilLens('storm-tile-blowout-farmer', 'soil.N/P/K', FERTILE, DEPLETED, ['drained','blown-out'])` (`lifecycle-drivers-environmental.ts:964`). It patches soil fertility, never calls a tile helper, and never installs tile or rolls a storm, so the published careful-vs-control delta does not measure blowout or repair.
- `runLensCounterfactual` defaults `days` to `spec.horizonDays ?? 1` (`scenario-library.ts:795`) and `runAllLensCounterfactuals` passes no day override (`:832-838`), so the shipped evidence is a 1-day soil proxy — not a 365-day drainage-resilience result.

## How to fix

Replace the lens with a 365-day `drainage_resilience` driver that installs tile on both arms, rolls a seeded storm, repairs only on the careful arm, and reads `nav`/`cash` plus final drainage coefficient. This is the highest-priority fix.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Within a season, blowout → capacity loss → fieldwork drag → priced repair is live (stages 3-5), and sediment now debits soil nightly (stage 6). Cash and NAV therefore move with drainage decisions inside a run. Governing symbols re-verified in `src/`: `blowoutProbabilityForField`, `runoffForField`. Leading caveat: [High] the profit lens prices soil fertility, direct repair can charge twice and repair never restores the waterway.
