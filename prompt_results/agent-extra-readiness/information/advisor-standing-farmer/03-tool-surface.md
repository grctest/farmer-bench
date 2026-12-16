# Stage 3 — Tool surface

Question: do `get_advice`, `get_info_network` and `get_standing` surface both the band and the advice?

## What works

- `get_advice` (no source) returns `advice`, `lines`, `standing`, `appliedWeighting` (= `report.standingWeight`) and `sources` (`src/farmbench/tools/registry/info-advice.ts` lines ~389–434).
- `get_standing` returns `standingRating` for the live finance state (`src/farmbench/tools/registry/observe.ts` lines 1417–1435).
- `get_info_network` returns the info snapshot (sensors, subscriptions, scouting, trials, marketing plan, forecast calibration) but no standing or advice weighting.

## What is broken or missing

- `get_info_network` does not surface standing or weighting, so the persona's "pull advice and standing from the network tool" step needs `get_advice`/`get_standing` instead (minor).
- The weighting is reported but not applied (Stage 4).

## Evidence

- Source-verified: `info-advice.ts` lines 389–434; `observe.ts` lines 1417–1435 and 1518–1535.
