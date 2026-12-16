# Soil-erosion runoff farmer - environmental readiness audit

Lens: rain and ground cover drive soil erosion and P/K runoff as a real
externality, answered by neighbour water-quality complaints. Fixed seed, 365
days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. No full-season run or provider was executed.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-tillage-and-residue.md](02-tillage-and-residue.md) |
| 3 | [03-rain-erosion-runoff.md](03-rain-erosion-runoff.md) |
| 4 | [04-neighbour-complaint.md](04-neighbour-complaint.md) |
| 5 | [05-fertility-yield-debit.md](05-fertility-yield-debit.md) |
| 6 | [06-profit.md](06-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The chain is live: `runoffForField` is a shared slope/cover-aware authority,
the agronomy Night pass books a topsoil/P/K/N/OM debit, waterway sediment is
routed, and the `runoff` complaint is derived from real eroding-field state and
docks standing. Weak points: bare unmanaged ground is exempt (the most
erodible state), the erosion rain input is a per-day synthesis rather than a
seasonal total, and slope is inferred from soil class only. One Medium-High,
three Medium, two Low.

## Key sources

`src/farmbench/engine/soil.ts#runoffForField`, `#slopePctForField`,
`#coverFractionForField`, `#erosionLossKgHaPerYear`, `#phosphorusPotassiumRunoffKgHa`,
`#applyErosionSoilDebit`; `src/farmbench/engine/agronomy.ts#createAgronomySystem`
(lines 1508-1545); `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`;
`src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossForField`;
`src/farmbench/engine/community.ts#causalComplaintSignals`,
`#COMMUNITY_COMPLAINT_KINDS`, `#recordNeighbourComplaint`;
`lat.md/crops.md#Soil`, `lat.md/community-welfare.md#Community standing`.
