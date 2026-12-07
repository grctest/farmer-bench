# Stage 12 — Profit, invariants and repeatability

## Stage question

Can a fixed-seed year reconcile through purchase/lease, fuel, chemical waste, maintenance, repair, lay-up and sale, do hours/condition and the 180-day calibration persist, do guards fail safely, and do invariants/scoring include the asset and costs?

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
| Invariants | `src/farmbench/engine/state/invariants.ts:1449-1456` | source-verified | Confirmed |
| Lease settlement | `src/farmbench/engine/finance/obligations-night.ts:425-493` | source-verified | Recurring |
| Fuel posting | `src/farmbench/engine/machinery.ts:1243-1273` | source-verified | Integer cents |
| Maintenance | `machinery.ts:267-273` | source-verified | 2% + 12,000 |
| Calibration waste | `src/farmbench/engine/machinery-system.ts:1213-1252` | source-verified | 15% + overlap |
| Sale | `src/farmbench/tools/registry/machinery.ts:1493-1555` | source-verified | Net fees |
| Cold cap | none | source-verified (absence) | SPS-01 |

## Fixed-seed arithmetic (source-derived, no run)

New sprayer at 14,000,000¢:

- Fuel: 12 L/h × 135¢/L = 1,620¢/h before bulk discount.
- Service per 100 h: 2% × 14,000,000 + 12,000 = 292,000¢.
- Immediate liquidation: 10,500,000¢ gross minus 3% and 15,000¢ ≈ 10,170,000¢ net.
- An overdue sprayer wastes 22.5% of applied chemical without RTK (15% over-application + 7.5% overlap); with RTK only the 15%.

Used unit at 7,350,000¢ mints at condition 58 with a full-condition basis of the new price; after the 2,000 h factor and 0.75 haircut its realistic resale is roughly 4.0M¢, a ~45% paper loss. These are arithmetic facts, not a profitability result.

## Full trace

- Tools: acquisition, fuel, calibration, spray, service/repair, lay-up, sale.
- Engine: machinery Night pass, calibration consequences, finance obligations, scoring.
- Observation: status/notices.
- Ledger / NAV: one post per event.
- Invariants: basis/cash equality.

## Source-verified specifics and gaps

- Technical support is complete in source.
- Economic viability is not established; the 35-day lead, 292,000¢ service interval, 12 L/h burn and calibration waste materially affect it.
- SPS-01/02 are repeatability risks.
- No runtime probe.
