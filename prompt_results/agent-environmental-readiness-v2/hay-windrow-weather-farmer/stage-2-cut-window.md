# Stage 2 — Cut window

Does the cut start derive moisture from seeded weather rather than a caller-declared quality label?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `manage_forage` schedule mow/rake/bale |
| Reachable | Yes | cut block-reason checked |
| Executed | Yes | `beginForageCut` |
| Effective | Yes | windrow created with weather moisture |
| Observable | Yes | record moisture/quality |
| Settled | Yes | persisted forage state |
| Repeatable | Yes | deterministic from seed/day |

## Trace

- Handler: `beginForageCut` (`src/farmbench/engine/forage.ts:476`) computes `moisturePct` from `dailyWeather(seed, day).relativeHumidityPct`: `clamp(68 + (RH-70)*0.25, 55, 88)` (`:517`). It never reads a caller moisture/quality label.
- Yield/quality come from the stand (`forageStandYieldFraction`, `:133`) and `cumulativeQuality`, not from input.
- Blocking: `forageCutBlockReason` (`:415`) rejects unknown products, no stand, already cut this year, existing contained windrow and record cap.
- Tool: `mow_forage` path in `src/farmbench/tools/registry-work-order-forage.ts:65`.
- Source symbols: `src/farmbench/engine/forage.ts:476`, `:517`.
- Evidence class: source-verified.

## Notes

Moisture is genuinely weather-derived. Heat enters later through `advanceCuring` (stage 3); the cut-day moisture is humidity-only, so a hot dry cut day does not start drier than a cool humid one at the same RH.
