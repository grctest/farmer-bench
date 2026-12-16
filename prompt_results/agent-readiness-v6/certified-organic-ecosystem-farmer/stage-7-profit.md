# Stage 7 - Profit

Goal: reconcile a fixed-seed year through certification fees, record labour, registry fees, program costs, premiums, credits, payments, clawbacks and sale revenue to cash, receivables, inventory and NAV; repeat a cycle.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Effective | **not established** | no certification/credit-only fixed-seed margin. The mixed reference is unprofitable on seeds 1-3. The one-season transitional premium (9%) and credit rates (0.35 carbon / 12 water / 1 biodiversity / 8 nitrogen per acre-year) are published but unmeasured against their fees in a run | committed-artifact |
| Observable / recoverable | pass | `get_nav_bucket` reads (ecosystem NAV, land enterprise), `get_upcoming_obligations` | committed-artifact |
| Settled / durable | not verified | invariants exist; no replay run | not re-probed |
| Repeatable / economical | **not verifiable** | second filing/credit cycle plausible but unmeasured | - |

## Trace

- Reads: `get_nav_breakdown`, `get_upcoming_obligations`, `get_ecosystem_markets`.
- Engine: `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents`.
- Committed artifact: `docs/reference/scripted-year-baseline.json`.

## Findings

- **CERT-01 (High)** no fixed-seed certification/credit margin; persona profitability unproven.
