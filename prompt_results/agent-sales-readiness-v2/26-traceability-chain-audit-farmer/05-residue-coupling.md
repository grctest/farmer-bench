# Stage 5 — Residue coupling

## Scope

Call `residueTestOutcome` through the public sale surface; does lineage affect
the outcome?

## Code path

- `src/farmbench/engine/food-safety.ts#residueTestOutcome` (line 252):
  - `UNTRACEABLE_FOREIGN_MATTER_RISK = 0.2` (line 247);
  - when `traceable === false`, the seeded `foreign_matter` draw fails with
    `reason: 'FOREIGN_MATTER'`, `riskPct: 20`, `fineCents: RESIDUE_TEST_FINE_CENTS`
    (30,000c);
  - when `traceable !== false`, foreign-matter risk is 0.
- `residueTestAcrossLots` (line 364) passes
  `traceable: traceabilityComplete(lot)` for every saleable lot.
- Public surfaces that call it:
  - `run_residue_test` (`src/farmbench/tools/registry/food-safety-residue-lab.ts:274`);
  - `get_residue_status` (`quotes.ts:885`);
  - `sell_product` (`markets.ts:1514`);
  - `sellLivestockProduct` (`registry-livestock-sales.ts:890`);
  - livestock sale gate (`engine/livestock-sale-gate.ts:207`).

For a residue-tested product, `sellLivestockProduct` also refuses an untraceable
lot at `registry-livestock-sales.ts:850` with `TRACEABILITY_INCOMPLETE` before
the residue draw, so the 20% risk is mainly visible through the lab screen and
the status reads (and any route that skips the untraceable gate).

## Fixed-seed evidence (`--seed 1`)

`run/probe-sale-and-residue.ts` scans seed-1 lot ids for an untraceable lot that
fails while the same lot id is traceable passes:

```json
{"hit":"L-SCAN-7",
 "untraceableOutcome":{"tested":true,"passed":false,"reason":"FOREIGN_MATTER","riskPct":20,"fineCents":30000},
 "traceableOutcome":{"tested":true,"passed":true,"reason":"OK","riskPct":0,"fineCents":0}}
```

Through the public `run_residue_test` tool on an eggs lot:

| Lot | Code | Passed | Reason | Fee | Fine | Cash delta |
|---|---|---|---|---|---|---|
| untraced `L-SCAN-7` | `OK` | false | `FOREIGN_MATTER` | 1,500c | 30,000c | **−31,500c** |
| traced `L-SCAN-7` | `OK` | true | `OK` | 1,500c | 0 | **−1,500c** |

The persisted result is written to the lot (`withPersistedResidueResults`) and
a failed screen also records a violation and fine through the tool, so the
difference is a real, durable cash and compliance effect.

## Verdict

**Works.** Lineage is a real input to the residue outcome: an untraceable lot
carries a 20% foreign-matter rejection risk and a 30,000c fine under seed 1,
while the same lot with lineage passes. This is a genuine economic effect of
lot lineage, not a notice.

Note: for grain (not in `RESIDUE_TESTED_PRODUCTS`), no residue test runs and
lineage is not consulted at all; see
[06-rejection-and-risk.md](06-rejection-and-risk.md).

