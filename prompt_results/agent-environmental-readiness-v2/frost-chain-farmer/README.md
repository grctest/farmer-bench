# Frost-chain farmer - environmental readiness audit

Lens: the full frost chain - stand kill, harvest-grade gates, forecast arming,
protection capacity and a structural buffer. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-planting-gate.md](02-planting-gate.md) |
| 3 | [03-stand-kill.md](03-stand-kill.md) |
| 4 | [04-harvest-grade-gate.md](04-harvest-grade-gate.md) |
| 5 | [05-forecast-arming.md](05-forecast-arming.md) |
| 6 | [06-capacity-buffer.md](06-capacity-buffer.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

Hardiness is one table for planting, protection, kill and harvest; arming is
capped per night and priced; the structural buffer is real. The chain still has
a one-night guard offset, an unconditional frost quality penalty, an uncalled
field-level harvest gate, and unpruned arm records. One High, three Medium, two
Low.

## Key sources

`src/farmbench/engine/timing-curves.ts#frostKillFactor`;
`src/farmbench/engine/weather.ts#frostHarvestGate`;
`src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS`,
`#PLANTING_FROST_HARDINESS_C`, `#frostPlantingGate`, `#frostProtectionOutcome`,
`#FROST_CROP_HARDINESS_C`;
`src/farmbench/engine/water-operations.ts#armFrostProtection`,
`#advanceWaterOpsNight`, `#MAX_FROST_ARMS_PER_NIGHT`, `#frostHarvestGateForField`;
`src/farmbench/engine/protected-cultivation.ts#frostBufferC`;
`src/farmbench/engine/agronomy.ts` (guard read at line 1865);
`lat.md/land-water.md#Irrigation hazards and frost`.
