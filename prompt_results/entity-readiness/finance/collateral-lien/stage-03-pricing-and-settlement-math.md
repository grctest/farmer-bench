# Stage 03 — Pricing and settlement math

Verify lien guard at every sale outlet and schema parity for the cited aliases. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Guard | lender.ts:661-688 `lienSaleGuard` -> `SALE_REQUIRES_LIEN_RELEASE` | source-verified | live |
| Call sites | 18 `lienSaleGuard(` occurrences across 17 files (engine + registries) | source-verified | enumerated |
| Aliases | finance-credit.ts:1165-1188 register `record_collateral_pledge`/`record_lien_release` via `creditAliasInvoke:83` | source-verified | live |
| Provider schemas | input-schema-fallbacks.ts:226-254 spreads `raw.tools` (JSON) into `TOOL_ARG_KEYS_BY_NAME`; JSON admits `loanId`/`loan_id`/`collateralId`/`rating`/`guaranteePct` on canonical tools | source-verified | LIEN-01 now-fixed |
| Residual | alias tool names and `pay_off_lien` absent from fallback map -> only COMMON keys | source-verified | LIEN-04 |

## End-to-end trace

- **Exposed**: canonical tools provider-visible with full aliases; alias tool schemas thin
- **Reachable**: guard evaluated at each sale outlet
- **Executed**: specific rejection before settlement
- **Effective**: pledged asset cannot be sold until release
- **Observable**: code names enabling tool `release_lien`
- **Settled / durable**: no post on rejection
- **Repeatable**: release clears the gate

## Verdict

Partially functional. Finding: LIEN-04 (Low, open); LIEN-01 resolved.
