# Stage 6 — Observation and alerts

## Claim under audit

Do the status tool and `buildObservation` disclose processor standing band, the next enabling tool, and the quote actually applied at sale?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `observe-views.ts:1030-1042` | source-verified | generic counterparty slice exposes every `state.reputation.counterparties` entry (includes `processor`) |
| `observe.ts#SalesObservation.saleableLots:1483-1485` | source-verified | reputation/grade-adjusted payable quotes are exposed |
| `observe.ts#SalesCullObservation:1469-1479` | source-verified | cull candidacy + `readQuoteCentsPerHead` + `enablingTool` |
| `markets.ts#get_processor_queue:1506-1512` | source-verified | queue and remaining daily slot capacity |
| `markets.ts:1065-1072` | source-verified | `BUYER_SUSPENDED` discloses `enablingTool:'appeal_contract_default'` |
| `markets.ts:1425-1426` | source-verified | sale `data` discloses score and price multiplier actually used |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Observable | `observe`, `get_processor_queue`, `get_market_prices` | observe domain, phase `*` | read-only | n/a | n/a | counterparty slice, cull quote, queue notices | n/a | `observe-views.ts#...`, `markets.ts#get_processor_queue` | source-verified |
| Recoverable | suspended buyer / no slot notices | n/a | non-destructive returns | n/a | state untouched on rejection | `enablingTool` in `data` | no cash movement | `markets.ts:1065,1186` | source-verified |

The stale "observation uses only a band-derived quote" claim is **partially resolved**: saleable-lot quotes are now reputation-adjusted and the sale result discloses the live multiplier, but the cull read quote is not built from the same `getBuyerStanding` resolver (P-05, Low).

## Verdict

**Partially functional (source).** Standing band and enabling tools are visible; exact applied multiplier is not consistently disclosed. Runtime not re-probed.

## Regression scenarios

Positive: an observation at a mid-band processor score shows the same multiplier the sale applies. Negative: displayed and realized quotes diverge; test must fail after P-05 fix.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
