# Stage 3 - Wet bin

Does the wet-bin spoilage rate apply per hour when a damp lot enters storage?

**Verdict: YES for stored lots; NO for staged damp lots.**

## Stored lots

`src/farmbench/engine/drying.ts#grainNightShrinkLossBase` (lines 679-690) charges

```
wetBinSpoilageBu(quantity, wetBinNightHours(lot), WET_BIN_SPOILAGE_RATE_PER_HOUR, prep)
```

when the lot carries `wetHoldingLimitHours` and is not staged outdoors.
`WET_BIN_SPOILAGE_RATE_PER_HOUR` is 0.001 (line 605) and `wetBinSpoilageBu` compounds it
hourly, `quantity * (1 - (1 - rate)^hours)` (lines 525-552). `wetBinNightHours` (lines
631-635) settles at most 24 hours and at least 1, matching the once-per-day Night pass,
and the wet clock itself advances by elapsed phase hours in
`src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` (lines 809-859).
Aeration and drying can clear the clock (`aerateGrainLot`, `dryGrainLot`). The
`WET_HOLDING_LIMIT` notice is emitted from the market pass (lines 540-547).

## Staged lots

The staged-outdoor branch returns before the wet-bin branch (line 666 vs line 679). A damp
lot sitting in the yard is therefore charged open-air exposure (about 0.21%/day) instead of
wet-bin spoilage (about 2.4%/day at 24 hours). The lens description says staged grain
suffers "uncovered and vermin multipliers **plus** wet-bin spoilage"; the code applies
one or the other. This is OAS-03.

Conversely, the agent-facing `nextDaySpoilagePct` for that same staged lot is computed
with the wet-bin formula (`grainStorageRiskReadout`, lines 1801-1804), so the readout and
the writer disagree in opposite directions depending on the lot (OAS-04).

## References

- Design intent: `lat.md/crops.md#Yield and harvest`,
  `lat.md/finance.md#Night settlement`.
- Source: `src/farmbench/engine/drying.ts#wetBinSpoilageBu`,
  `src/farmbench/engine/drying.ts#WET_BIN_SPOILAGE_RATE_PER_HOUR`,
  `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`.
