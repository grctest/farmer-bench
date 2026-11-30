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

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. LIEN-02 whatIf `rateBps`; LIEN-04 alias tool names lack fallback keys; LIEN-03 sale-outlet note informational. Post-remediation context: LIEN-01 — canonical `pledge_collateral`/`release_lien`/`get_lender_status` schemas admit their handler aliases. Current authoritative symbols: `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/lender.ts#eligibleCollateralFromState`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
