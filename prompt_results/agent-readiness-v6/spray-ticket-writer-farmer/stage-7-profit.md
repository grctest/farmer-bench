# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Ticket-driven costs and crop effects reach sale lots | `spray_field`, harvest, `sell_spot`, `settle_elevator` | standard sale gates | residue/quality gates at every outlet | harvest/Night | lots, residue state | alerts | dual-basis NAV | market-sale-paths.ts, scoring.ts | source-verified |
| Completeness vs blank changes cash | `spray_field` | drift multiplier differences | priced at settlement | n/a | n/a | n/a | factor delta | sprayTicketDriftMultiplier | source-verified |
| Breached vs stopped passes differ | `spray_field` | breach priced only at completion | charge posts once | Night | violation seam | notice | ledger | priceSprayStopBreach | source-verified |
| Year-boundary persistence and persona profit | full season | no persona-pure A/B exists | n/a | Night passes | invariants | n/a | reference seeds 1–3 unprofitable | scripted-year-baseline.json | committed-artifact |

## Complete source trace

Ticket completeness changes the priced drift factor and breach charges post through the ledger, so a complete-versus-blank or breached-versus-stopped comparison is mechanically representable. Sale outlets enforce residue/quality gates and NAV counts effects once. However, no fixed-seed persona-pure A/B isolates ticket quality, and the committed reference reports seeds 1–3 unprofitable. Technical support is partial (pricing is live, proactive stop is not); economic viability is **not verifiable** from a source-only audit.

## Stage findings

- No new finding: persona profitability is explicitly not verifiable without a persona-pure fixed-seed A/B.

## Evidence class note

Source rows are **source-verified**; the reference figure is a **committed-artifact**. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
