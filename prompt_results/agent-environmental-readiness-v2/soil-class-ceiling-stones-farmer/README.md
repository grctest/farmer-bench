# Soil-class ceiling stones farmer — audit index (renewed 2026-11-30)

Audit of inherent soil grading — class yield ceilings, wet compaction, stone damage and stale lime — through the public tool surface over a 365-day season, against current source and non-test `lat.md` docs plus root `README.md`. All findings re-verified against current source.

| Document | Loop stage | Verdict |
|---|---|---|
| [stage-1-soil-class-orientation.md](stage-1-soil-class-orientation.md) | Soil class orientation | Works; multiplier + status published |
| [stage-2-class-yield-ceiling-on-the-crop-plan.md](stage-2-class-yield-ceiling-on-the-crop-plan.md) | Class yield ceiling | Works |
| [stage-3-wet-ground-compaction-uplift.md](stage-3-wet-ground-compaction-uplift.md) | Wet-ground compaction uplift | Partial; harvest weight omitted |
| [stage-4-stone-damage-and-bruise-dockage-at-harvest.md](stage-4-stone-damage-and-bruise-dockage-at-harvest.md) | Stone damage and dockage | Works; generic work order |
| [stage-5-stale-lime-ceiling-drag.md](stage-5-stale-lime-ceiling-drag.md) | Stale lime ceiling drag | Works |
| [stage-6-profit.md](stage-6-profit.md) | Profit | Stone-only proxy proof |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes | 3 current findings |

**Overall verdict:** PARTIAL — class ceilings, stone damage and stale lime are live and settled, and `buildObservation` now carries class multiplier plus provisional status. Remaining gaps: harvest-time compaction omits implement weight/pressure, the proof covers stone load only, and stone picking lacks a dedicated tool. Three former findings are resolved. Evidence: [S] source-verified, [A] committed-artifact. No provider or test suite was run; nothing outside this folder written.
