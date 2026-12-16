# potato_pvy / potato_blackleg - stage trace

Evidence class: source-verified (no runtime probe). Gates E/R/X/F/O/S/P.

## Stage 1 - Identity and profile
All gates pass. Two distinct keys with their own fields; both marked
`provisional: true`. Finding PP-01 (Low): provisional magnitudes have no calibration.

## Stage 2 - Pressure and infection model
Gates: E pass, R pass, X pass, F partial, O pass, S pass, P pass. The generic
pressure math applies, but the first-match potato path resolves late blight for
settlement reads, so PVY/blackleg pressure is only reachable through the advisory
surface that opts into provisional profiles.

## Stage 3 - Advisory-only separation
All gates pass. `pestDailyGrowth`/`projectResistanceTrajectory` advisory;
`pestLossBand` settlement is the shared path.

## Stage 4 - Live settlement path
Gates: E/R/X/F/O pass; S partial. `sclerotiniaHarvestSettlement` does not apply to
these profiles; the source comment explicitly disclaims grade effects.

Finding PP-02 (Medium): no persisted pressure channel carries PVY/blackleg into grade. Fix: add a per-profile persisted pressure channel or keep the profiles advisory-only in every readout.

## Stage 5 - Economic threshold and treatment
All gates pass. Threshold formula live; spray gates enforced; profile costs used.

## Stage 6 - Crop loss and quality
Gates: E/R/X/F/O/S pass; P partial. Loss reach is the same as PP-02.

## Stage 7 - Resistance across seasons
All gates pass. `resistanceFactorAfterSpray` shared path.

## Stage 8 - Beneficial and wildlife interaction
All gates pass. Shared beneficial/wildlife factors.

## Stage 9 - Observation and alerts
All gates pass. `profileForCropState` discloses provisional profiles; alerts name the next tool.

## Stage 10 - Failure modes and recovery
All gates pass. Unknown profile ids and out-of-stage crops refuse specifically.

## Stage 11 - Profit and repeatability
Gates E/R/X/F/O/S pass; P not verified. No fixed-seed season executed.
