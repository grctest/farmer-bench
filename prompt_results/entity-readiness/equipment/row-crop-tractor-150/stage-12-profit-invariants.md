# Stage 12 — Profit, invariants and repeatability

## Stage question

Can a fixed-seed year reconcile, do hours/condition/service persist, do guards fail safely, and do invariants/scoring include the asset and costs?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | All tools |
| Reachable | Pass | source-verified | Agent-driven |
| Executed | Pass | source-verified | Wired |
| Effective | Pass | source-verified | Persisted truth |
| Observable & recoverable | Pass | source-verified | Status/notices |
| Settled & durable | Pass | source-verified | Invariants/scoring |
| Repeatable & economical | Partial / not established | source-verified + arithmetic | Persistence yes; profitability no |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Scoring includes machinery | `src/farmbench/engine/scoring.ts:574-577` | source-verified | Confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts:1449-1458` | source-verified | Confirmed |
| Lease settlement | `src/farmbench/engine/finance/obligations-night.ts:425-493` | source-verified | Recurring |
| Fuel posting | `src/farmbench/engine/machinery.ts#fuelConsumptionPosting` (`:1243-1273`) | source-verified | Integer cents |
| Maintenance | `machinery.ts#machineMaintenanceCostCents` (`:267-273`) | source-verified | 2% + 12,000 |
| Sale | `src/farmbench/tools/registry/machinery.ts:1493-1555` | source-verified | Net fees |
| Cold cap | none | source-verified (absence) | RC150-01 |

## Fixed-seed arithmetic (source-derived, no run)

New 150 hp tractor at 7,000,000¢:

- Fuel: 14 L/h × 135¢/L = 1,890¢/h before bulk discount.
- Service per 100 h: 2% × 7,000,000 + 12,000 = 152,000¢.
- Immediate liquidation: 5,250,000¢ gross minus 3% and 15,000¢ ≈ 5,077,500¢ net.

Used unit at 3,675,000¢ mints at condition 58 with a full-condition basis of the **new** price (7,000,000¢), so its realistic resale is 7,000,000 × 0.58 = 4,060,000¢, then the 2,000 h wear (0.4) and age (0.1) factors → 2,030,000¢, then the 0.75 haircut → **~1,522,500¢**: a **~59% paper loss** on acquisition (corrected in the enhancement pass; the earlier ~2.0M¢ / ~45% figure stopped before the haircut). These are arithmetic facts, not a profitability result.

## Full trace

- Tools: acquisition, fuel, configure, calibrate, service/repair, lay-up, sale.
- Engine: machinery Night pass, finance obligations, scoring.
- Observation: status/notices.
- Ledger / NAV: one post per event; scoring sums resale.
- Invariants: basis and cash equality.

## Source-verified specifics and gaps

- Technical support is complete in source.
- Economic viability is not established; the used-unit paper loss and 152,000¢ service interval are material.
- RC150-01/02 are the repeatability risks.
- No runtime probe.
