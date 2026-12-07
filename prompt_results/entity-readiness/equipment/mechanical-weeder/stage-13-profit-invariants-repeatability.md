# Stage 13 — Profit, invariants and repeatability

**Question:** Can a fixed-seed 365-day run reconcile purchase/lease, diesel, attach/travel, service, breakdowns, parts, lay-up and resale against the weed/resistance state actually changed, and does a second season persist?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | **Not verifiable** | not re-probed |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Tick drives orders/Night | `tick.ts:87` | source-verified | Pass |
| Ledger posts once | `ledger.ts:147` | source-verified | Pass |
| Invariants on post-invoke state | `state/invariants.ts:117` | source-verified | Pass |
| Score includes assets | `scoring.ts:1028` | source-verified | Pass |
| Seedbank and resistance persist | `field.weedSeedbank`, `field.weedResistance` | source-verified | Pass |
| Herbicide resistance benefit | — | source-verified | **No (WEED-01)** |
| Profitability | — | **not re-probed** | Unproven |

## Reconciliation sketch (source-derived)

- Capital 900,000¢ / 472,500¢ used / 20,250¢ lease-month.
- Operating: tractor diesel, service (2% + 12,000¢), repairs, 8,500¢ lay-up.
- Benefit: lower seedbank and avoided herbicide cost (`weedSpeciesTreatmentChargeCents` `engine/pests.ts`), offset by timing injury and mechanical resistance.
- No P&L is asserted; catalog economics are `estimate`/`low`.

## Specifics and gaps

- Technical path source-verified; economic result not established.
