# Stage 6 — Decay-to-price

**Stage verdict:** Functional
**Findings:** none
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Grade discounts | `grade-discounts.ts#GRADE_DISCOUNTS` | source-verified |
| Sale price authority | `market-sale-paths.ts#settledLotPriceCents` | source-verified |

## Complete trace

- **Exposed:** florist_direct / flower_cull channels
- **Reachable:** graded bunch lot
- **Executed:** lot booked price consumed at sale
- **Effective:** warm-held lot earns less
- **Observable:** grade disclosed
- **Settled:** cash posts once
- **Repeatable:** cull cannot pass as grade a

## Fix / next step

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — F-C5 nightly decay reads stamped lot values**. Current authority/authorities: `flower-quality.ts#advanceFlowerQuality (stamped values)`, `infrastructure-assets.ts#failedStorageSpoilageFactor`. No dispatcher probe, live provider, `bun test` or full suite was run.
