# river_bottom_80 entity audit

Audit of the single parcel `river_bottom_80` (80 acres, soil class A,
`flood_risk`, purchase price 520,000¢/acre, no starting lease) end to end in the
FarmBench simulation.

Fixed evidence setup: **seed 42**, **current ruleset**, opening scenario
**"standard diversified farm"**, horizon **365 days**. Runtime behaviour is
**not re-probed** (source-only audit; see `verification.md`).

## Verdict

| Dimension | Result |
| --- | --- |
| Overall | **Partially functional** |
| Technical support | Catalog identity, soil, history, zones, drainage, observation and the rent auction are wired. But `flood_risk` is only a setback/advisory label, and the only affordable acquisition path at opening is **financing**, which corrupts the ledger/term-loan invariant and leaves the debt after sale. |
| Economic viability | **Not established.** 80 ac × 520,000¢ = 41,600,000¢ (+832,000¢ closing) exceeds the 10,000,000¢ opening cash, so a cash purchase is impossible in year 1. Financed purchase needs an 8,486,400¢ down payment (80% LTV floor), which fits cash but trips the invariant defect. Engine rent reserve is ~17,805¢/ac (~1,424,400¢/yr), not the catalog 28,000¢/ac. |

## Index

- [stage-01-03-identity-acquisition-lease.md](stage-01-03-identity-acquisition-lease.md)
- [stage-04-07-soil-condition-history-zones.md](stage-04-07-soil-condition-history-zones.md)
- [stage-08-10-drainage-auction-observation.md](stage-08-10-drainage-auction-observation.md)
- [stage-11-12-sale-profit-repeatability.md](stage-11-12-sale-profit-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Entity facts (source-verified)

- Catalog row: `src/farmbench/catalog/data/parcels.json:19-27` (80 ac, A,
  `flood_risk`, `starting_lease: false`, rent `null`, purchase 520,000¢/ac).
- `flood_risk` consumers: `scenario.ts:458` and `water-rights.ts:1419` set
  `distanceToWaterM = 8`; `observability.ts:567-572` publishes `floodRisk` and a
  caution note; `land-auctions.ts:190-197` publishes the flag. No consumer
  changes waterlogging, ponding, trafficability, blowout probability or yield.
- A-class soil maps to `silt_loam` on lease/auction field creation
  (`tools/registry/leases.ts:116-120`) and `slopePctForField` returns 1%
  (`soil.ts:1359-1366`).
