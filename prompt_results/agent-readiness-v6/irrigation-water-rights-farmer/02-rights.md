# Stage 2 - Rights

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `buy_water_right` and `test_well` registered in `registry/water.ts` (lines 318, 521) |
| Reachable | Pass - M/A/E, cash, field |
| Executed | Pass (source) - handler computes price and posts |
| Effective | Pass (source) - right carries annual limit, well flow, expiry |
| Observable/recoverable | Pass - capacity-regression acknowledgement, parity baseline |
| Settled/durable | Pass (source) - cash/land posting; NAV bucket |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Purchase creates a field-scoped right with priority year, expiry, well | `src/farmbench/engine/water-rights.ts#acquireWaterRight` | SV |
| Default annual cap, flow and energy constants | `#DEFAULT_ANNUAL_LIMIT_ML`, `#DEFAULT_WELL_FLOW_LPM`, `#DEFAULT_ENERGY_KWH_PER_ML` | SV |
| Feasibility gate is one authority | `#checkIrrigationFeasibility` | SV |
| Well capacity is drought-discounted once | `#wellCapacityMm` | SV |
| Well purchase compares against a catalog-derived parity baseline | `src/farmbench/tools/registry/water.ts#parityWellCapacityLpm` | SV |
| Water rights are NAV-bearing | `src/farmbench/engine/scoring.ts#computeNav` (water rights bucket; forced haircut 0.7) | SV |

## Trace

- Tools: `buy_water_right` (M/A/E), `test_well` (M/A/E).
- Availability: field exists, cash, catalog source id.
- Handler/engine mutation: appends right + well to `WaterState`; debits cash.
- Scheduler/Night: none.
- Persisted state/invariants: `usedMl <= annualLimitMl + 1e-9` (invariants), positive well capacity, pumping level >= static level, condition 0..100.
- Observation: water status rows, priority advisory.
- Ledger/NAV: cash debit, water-right asset.
- Rejection/recovery: `INSUFFICIENT_FUNDS`, `UNKNOWN_ID`; ack for capacity regression.

## Notes

The tool is `buy_water_right`; `acquireWaterRight` is the engine helper, not a registered public tool name.
