# Stage 12 — Profit, invariants and repeatability

## Stage question

Can a fixed-seed year reconcile, do hours/condition/service persist, do guards fail safely, and do invariants/scoring include the asset and costs, noting the 21-day lead and 26 L/h burn?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Tools |
| Reachable | Pass | source-verified | Agent-driven |
| Executed | Pass | source-verified | Wired |
| Effective | Pass | source-verified | Persisted truth |
| Observable & recoverable | Pass | source-verified | Status/notices |
| Settled & durable | Pass | source-verified | Invariants/scoring |
| Repeatable & economical | Partial / not established | source-verified + arithmetic | Persistence yes; profitability no |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Scoring machinery | `src/farmbench/engine/scoring.ts:574-577` | source-verified | Confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts:1449-1458` | source-verified | Confirmed |
| Lease settlement | `src/farmbench/engine/finance/obligations-night.ts:425-493` | source-verified | Recurring |
| Fuel posting | `src/farmbench/engine/machinery.ts:1243-1273` | source-verified | Integer cents |
| Maintenance | `machinery.ts:267-273` | source-verified | 2% + 12,000 |
| Sale | `src/farmbench/tools/registry/machinery.ts:1493-1555` | source-verified | Net fees |
| Cold cap | none | source-verified (absence) | RC300-01 |

## Fixed-seed arithmetic (source-derived, no run)

New 300 hp tractor at 16,000,000¢:

- Fuel: 26 L/h × 135¢/L = 3,510¢/h before bulk discount.
- Service per 100 h: 2% × 16,000,000 + 12,000 = 332,000¢.
- Immediate liquidation: 12,000,000¢ gross minus 3% and 15,000¢ ≈ 11,625,000¢ net.

Used unit at 8,400,000¢ mints at condition 58 with a full-condition basis of the new price (16,000,000¢): 16,000,000 × 0.58 = 9,280,000¢, then the 2,000 h wear (0.4) and age (0.1) factors → 4,640,000¢, then the 0.75 haircut → **~3,480,000¢**, a **~59% paper loss** on acquisition (corrected in the enhancement pass; the earlier ~4.6M¢ / ~45% figure stopped before the haircut). These are arithmetic facts, not a profitability result.

## Full trace

- Tools: acquisition, fuel, configure, calibrate, service/repair, lay-up, sale.
- Engine: machinery Night pass, finance obligations, scoring.
- Observation: status/notices.
- Ledger / NAV: one post per event.
- Invariants: basis/cash equality.

## Source-verified specifics and gaps

- Technical support is complete in source.
- Economic viability is not established; the 21-day lead, 332,000¢ service interval and 26 L/h burn materially affect it.
- RC300-01/02 are repeatability risks.
- No runtime probe.
