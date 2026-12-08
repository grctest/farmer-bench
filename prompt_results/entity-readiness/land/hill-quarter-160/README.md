# hill_quarter_160 entity audit

Audit of the single parcel `hill_quarter_160` (160 acres, soil class C, no
features, purchase price 340,000¢/acre, no starting lease) end to end in the
FarmBench simulation.

Fixed evidence setup: **seed 42**, **current ruleset**, opening scenario
**"standard diversified farm"**, horizon **365 days**. Runtime behaviour is
**not re-probed** (source-only audit; see `verification.md`).

## Verdict

| Dimension | Result |
| --- | --- |
| Overall | **Partially functional** -> **Partially functional** (enhancement pass: HQ-03 re-graded Medium -> Low, NEW-01 added; no finding invalidated) |
| Technical support | Identity, C-soil erosion/runoff authorities, history, zones, drainage, observation and the auction are wired. But the parcel **cannot be purchased at opening even with maximum financing** (the 80% LTV minimum down payment exceeds starting cash), and a financed purchase corrupts the ledger/term-loan invariant and leaves the debt after sale. |
| Economic viability | **Not established.** 160 ac × 340,000¢ = 54,400,000¢ (+1,088,000¢ closing) = 55,488,000¢. Minimum down payment at 80% LTV is 11,097,600¢ > 10,000,000¢ opening cash, so purchase requires accumulated cash. Engine rent reserve ≈ 8,922¢/ac (≈1,427,520¢/yr), not catalog 28,000¢/ac. C ground also carries the highest slope (6%) and thus the highest erosion/runoff exposure. |

## Index

- [stage-01-03-identity-acquisition-lease.md](stage-01-03-identity-acquisition-lease.md)
- [stage-04-07-soil-condition-history-zones.md](stage-04-07-soil-condition-history-zones.md)
- [stage-08-10-drainage-auction-observation.md](stage-08-10-drainage-auction-observation.md)
- [stage-11-12-sale-profit-repeatability.md](stage-11-12-sale-profit-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Entity facts (source-verified)

- Catalog row: `src/farmbench/catalog/data/parcels.json:30-38` (160 ac, C, no
  features, `starting_lease: false`, rent `null`, purchase 340,000¢/ac).
- C-class soil maps to `clay_loam` on creation (`tools/registry/leases.ts:116-120`);
  `slopePctForField` returns **6%** for C ground versus 3% for B and 1% for A
  (`src/farmbench/engine/soil.ts:1359-1366`), feeding `runoffForField` and
  `erosionLossKgHaPerYear` (`soil.ts:1232-1246,1379-1418`).
- C soil rent multiplier is 0.82 in `leaseAuctionReserveCentsPerAcre`
  (`lease-engine.ts:717-724,769-792`).

## Enhancement pass

Re-verification against current `src/farmbench`: confirmed 6, corrected 1
(HQ-03), invalidated 0, superseded 0, needs-runtime 0, new 1 (NEW-01). See
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).
