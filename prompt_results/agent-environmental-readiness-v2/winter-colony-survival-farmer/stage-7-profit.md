# Stage 7 — Profit (winter-colony-survival farmer)

**Purpose.** Does a fixed-seed 365-day year reward overwintering strong colonies and punish neglect, or is winter loss cosmetic?

## What works

A paired priced counterfactual is committed: `lotLens('winter-colony-survival-farmer','wintered','lost', {100000 A}/{20000 processing}, …)` at `lifecycle-drivers-environmental.ts:858-865`. `committed-artifact`. Winter loss is not cosmetic — removals change the colony count, honey/pollination capacity and hive value; feed and mite preparation change the roll (stage 2/5). Baseline seeds 1–3 are `profitable:false` in `docs/reference/scripted-year-baseline.json` (benchmark-wide property).

## What is broken / missing

No new profit finding. The lens is a priced proxy over a honey lot seam, and F37-02 means the published calibrated curve is not the removal authority behind the hedge story.

## How to fix

After F37-02 lands, drive the careful/control arms through actual feeding/mite treatment and the winter settlement so NAV/survivor deltas reflect the real authority.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Committed `wintered` vs `lost` lens exists (priced proxy). Governing symbols re-verified in `src/`: `normalizeCalibratedSpeciesId`, `DROUGHT_DEARTH_SEVERITY`. Leading caveat: [Medium] the calibrated survivor curve is still advisory and the day-1 queen checkpoint preempts orientation.
