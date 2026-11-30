# Soil-erosion runoff farmer — audit index (renewed 2026-11-30)

Audit of rainfall/cover-driven soil erosion and P/K runoff as an environmental externality, through the public tool surface over a 365-day season against current source and non-test `lat.md` docs plus root `README.md`. All findings re-verified against current source.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Cover, slope, drainage exposure | Works; single runoff authority |
| [stage-2-tillage-and-residue-choices.md](stage-2-tillage-and-residue-choices.md) | Tillage and residue choices | Works |
| [stage-3-rain-driven-erosion-and-nutrient-runoff.md](stage-3-rain-driven-erosion-and-nutrient-runoff.md) | Rain-driven erosion and runoff | Works; conveyance-aware settlement |
| [stage-4-neighbour-water-quality-complaint.md](stage-4-neighbour-water-quality-complaint.md) | Neighbour complaint and standing | Works |
| [stage-5-fertility-and-yield-debit.md](stage-5-fertility-and-yield-debit.md) | Fertility and yield debit | Works; conflated soil-loss key |
| [stage-6-profit.md](stage-6-profit.md) | Profit | Proxy proof only |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes | 2 current findings |

**Overall verdict:** PARTIAL — erosion, runoff, sediment conveyance, debit and complaints are live and settled, and the former tool/settlement runoff split is resolved through one `runoffForField` authority. Remaining gaps: a conflated `soilLostKgHa` observation key and a generic soil-proxy profit lens with no profitable seed. Four former findings are resolved. Evidence: [S] source-verified, [A] committed-artifact. No provider or test suite was run; nothing outside this folder written.
