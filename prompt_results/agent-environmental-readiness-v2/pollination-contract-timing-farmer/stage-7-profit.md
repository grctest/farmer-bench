# Stage 7 — Profit (pollination-contract-timing farmer)

**Purpose.** Does a fixed-seed 365-day year reward timing contracts to bloom and punish misaligned rentals, or is settlement insensitive?

## What works

A paired priced counterfactual is committed: `lotLens('pollination-contract-timing-farmer','pollination lot value',{90000 A}/{20000 processing},['timed','missed'])` (`lifecycle-drivers-environmental.ts:914-920`). `committed-artifact`. Settlement is sensitive to timing: aligned flowering pays the full fee factor, misalignment pays 25% booking, and coordination/forage/bloom-spray scale the fee. Baseline seeds 1–3 are `profitable:false` in `docs/reference/scripted-year-baseline.json` (benchmark-wide property).

## What is broken / missing

No new profit finding. The lens is a priced proxy over a honey/pollination lot seam; F38-02 (free hive relocation) and F38-03 (unstable offer identity) are the practical frictions an agent hits before reaching settlement.

## How to fix

After F38-02/F38-03 land, drive the careful/control arms through accepted contracts with aligned vs misaligned windows and publish NAV/settlement deltas from the real settlement.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Committed `timed` vs `missed` lens exists (priced proxy). Governing symbols re-verified in `src/`: `stageForStandGdd`, `normalizeCalibratedSpeciesId`, `driftExposureForPlacement`. Leading caveat: [Medium] contract acceptance relocates hives for free and offer IDs embed mutable GDD-derived days.
