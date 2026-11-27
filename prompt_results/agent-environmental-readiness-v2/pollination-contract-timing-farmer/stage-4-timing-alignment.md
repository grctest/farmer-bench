# Stage 4 — Timing alignment (pollination-contract timing)

**Intent.** Rental window versus actual crop flowering via `stageForGdd`; can the agent tell whether they overlap?

**Source-verified chain.** The daily tick (`bees.ts:892-907`) builds `floweringFieldIds` from stands whose `stage === 'flowering'` or whose `stageForGdd(gddAccrued, gddTarget) === 'flowering'` (`:897-901`). For each accepted contract active that day, `contractsWithOverlap` (`:1347-1367`) increments `bloomOverlapDays` when any rented colony's seamed field is in `floweringFieldIds`. `phenology.ts#stageForGdd:433` returns `flowering` for GDD fraction in `[STAGE_GDD_FRACTIONS.flowering, grain_fill)`; runtime probe `stageForGdd(500,1000)='flowering'`. `predictedFloweringDayFor` (`lat.md/crops.md#Crop development`) is published in `get_field_status`, so the agent can plan ahead.

**Finding (Low).** `bloomOverlapDays` is only written into state during the daily tick and read back through `get_observation` (`ApiaryObservation:974`); `get_apiary_quality` omits it. **Fix:** surface it on the quality row for the orientation stage.

**Verdict:** alignment is computed from live phenology at both tick and settlement — not cosmetic.
