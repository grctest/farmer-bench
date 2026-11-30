# Stage 1 — Identity and terms — forward marketing contract

Verdict: **Functional**. Statuses `open|pending_payment|settled|defaulted` are live and settlement uses the published fallback factor; symbol attribution in the prompt is stale. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Forward statuses live | source-verified | `engine/markets.ts#ForwardMarketingContract` | present |
| Fallback factor 0.8 | source-verified | `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR:1036` | present |
| `contractSettlementCents` attribution | source-verified | `specialty-contracts.ts:169-183`, re-export `market-sale-paths.ts:98` | FWD-04 informational |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `sign_forward_contract`, `get_contract_terms` |
| Exact schema | market aliases admitted |
| Registration / availability | markets domain |
| Handler | creates contract from catalog crop and state terms |
| Engine mutation | contract appended with delivery/payment dates |
| Scheduler/Night caller | delivery/settlement passes |
| Persisted state / invariants | `state.market.contracts[]` |
| Observation / alert | contract_delivery / contract_payment deadlines |
| Ledger / NAV settlement | settlement from contract terms or fallback |
| Exact source symbols | `ForwardMarketingContract`, `contractSettlementCents` |
| Evidence class | source-verified |

## Findings raised here
FWD-04 (Low, informational, source-verified): prompt cites `market-sale-paths.ts` as owner but the symbol lives in `specialty-contracts.ts` and the forward path is `marketing-contracts.ts`.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. FWD-01 term readout prices every row off corn; FWD-02 force-majeure readout caller-labelled; FWD-04 stale symbol attribution. Post-remediation context: FWD-03 — `observe-alerts.ts#namedDeadlines` publishes next-year delivery with `get_contract_terms`. Current authoritative symbols: `src/farmbench/engine/observe-alerts.ts#namedDeadlines`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
