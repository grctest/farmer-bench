# strawberry planting block - FarmBench individual-entity readiness audit

Entity: `strawberry` perennial block (the only one that can bear in-year).
Prompt: `prompts/plan-prompt/perennial-05-strawberry-planting.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: a one-year bearing gate lets the block harvest and sell inside
  one run; establishment, training, prune/thin, grade harvest, lien-guarded sale,
  alerts and NAV are implemented. Its yield/price are tagged
  `FAST_BEARING_PERENNIAL_PROVISIONAL`, an explicit unverified marker, and the
  NAV/resale bases still differ.
- Economic viability: **not established**; the provisional yield/price is not a
  calibrated claim.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog exclusion, discovery | fully functional |
| 2 | Establishment and block creation | fully functional |
| 3 | Training system and crop load | fully functional |
| 4 | Dormant pruning and annual work | fully functional |
| 5 | Multi-year maturation and bearing gate | fully functional (in-year) |
| 6 | Yield factor mechanics | fully functional |
| 7 | Harvest and grade | fully functional |
| 8 | Sale and outlet gates | fully functional |
| 9 | NAV, value and removal | partially functional |
| 10 | Alerts and observation | fully functional |
| 11 | Failure modes and recovery | fully functional |
| 12 | Profit and repeatability | not verifiable (provisional) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.strawberry`:
  400 chill hours, 1-year bearing, 600,000c/ac, 14,000 lb/ac, biennial 0.05,
  target load 75, prune 12,000c/ac, thin 18,000c/ac.
- `src/farmbench/engine/perennial-blocks.ts#FAST_BEARING_PERENNIAL_PROVISIONAL`
  is registered in `PROVISIONAL_REGISTER` and `SOURCE_REGISTER`.
