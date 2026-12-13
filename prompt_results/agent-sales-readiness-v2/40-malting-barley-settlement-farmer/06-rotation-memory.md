# Stage 6 - Rotation memory

Does quality carry forward from prior nitrogen and timing decisions in
observable state?

## What works

- Nitrogen inputs persist on the field across split applications in
  `field.proteinPct`/`field.proteinInputs` (`src/farmbench/engine/crop-completion-harvest.ts:750-780`;
  seam comment `src/farmbench/engine/state/foundation-seams.ts:255`), so the
  harvest protein spec is a function of the season's N decisions, not a caller
  label.
- Rotation history prices quality: `refinedRotationQualityFactor`
  (`src/farmbench/engine/crop-quality.ts:640`) is called in the spatial tick
  (`src/farmbench/engine/spatial/grid-tick.ts:705`) and in `agronomy.ts:1992`,
  feeding stand cumulative quality, which the malting quality and the ≥0.75
  claim floor read (`markets-specialty.ts:1483-1487`).
- The harvest report stores `qualityHistory` and `cumulativeDailyQuality` on
  the lot (`crop-completion-harvest.ts:1347-1352`), and `advanceStoredCropQuality`
  ages it (`crop-quality.ts:1480-1585`).

## What is broken or missing

- **The memory is not observable through the tool surface.** `qualityHistory`
  on the harvest report is not in the sales observation slice
  (`src/farmbench/engine/observe-views.ts:855` onward) and no read tool returns
  it; the agent sees only grade/protein/moisture.
- **Rotation only affects the malting band indirectly.** The rotation factor
  changes cumulative quality, which can fail the `quality >= 0.75` claim floor
  (`markets-specialty.ts:1484-1487`) but does not change protein, moisture or
  germination - the specs the prompt says decide contract vs feed.
- **Stored quality decay applies to `lot.germinationPct` but not to the
  malting claim** (see `05-claim-status.md`), so the "remembered" quality is
  not what the claim reads.

## How to fix

1. Surface the harvest `qualityHistory` and current germination/moisture in the
   sales observation and a lot-quality read tool.
2. Feed rotation- and residue-derived N supply into
   `barleyProteinPctFromNitrogen` so prior seasons influence the protein band.
3. Read current lot quality (not harvest-time snapshots) in the malting claim.
