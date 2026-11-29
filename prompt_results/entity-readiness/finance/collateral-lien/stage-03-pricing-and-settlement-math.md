# Stage 3 — Pricing and settlement math — collateral and lien

Verdict: **Partial**. `lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` from a single shared source; the alias tool schemas do not admit the handler-read keys. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Guard code registered | source-verified | `core/errors.ts:52`, registered at `tools/tool-codes.ts:398` | present |
| Guard derives from state markers | source-verified | `lender.ts#lienSaleGuard:663-691` | present |
| Alias tools registered and forward | source-verified | `finance-credit.ts:1183-1201`, `creditAliasInvoke:83` | present |
| Alias tool schemas lack keys | source-verified | fallback JSON tools map | reproduces LIEN-04 |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `record_collateral_pledge`, `record_lien_release`, `pay_off_lien` |
| Exact schema | alias tools expose only COMMON keys + action via `fallbackArgKeysFor(name)` |
| Registration / availability | finance domain, M/A/E |
| Handler | forwards raw args to canonical pledge/release handlers |
| Engine mutation | pledge/release/payoff markers |
| Scheduler/Night caller | n/a |
| Persisted state / invariants | prefix markers |
| Observation / alert | pledge/release notices |
| Ledger / NAV settlement | headroom/payoff only |
| Exact source symbols | `creditAliasInvoke`, `TOOL_ARG_KEYS_BY_NAME` JSON |
| Evidence class | source-verified |

## Findings raised here
LIEN-04 (Low, source-verified, open): add alias tool names to the JSON tools map with canonical key sets.
