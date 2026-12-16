# Stage 1 — Identity and terms (collateral/lien)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Exposed | `pledge_collateral`, `release_lien`, `pay_off_lien`, aliases `record_collateral_pledge`/`record_lien_release`, `get_lender_status` in `src/farmbench/tools/registry/finance-credit.ts`/`finance.ts` | Pass |
| Constants | `LENDER_COVENANTS` (7), `COVENANT_THRESHOLDS`, `COVENANT_CHECK_DAY = 306`, `GUARANTEE_FEE_BPS = 150` | Pass |
| State-derived terms | `get_lender_status` publishes `recorded.rateBps` computed from persisted rating and `DEFAULT_PRIME_PCT`; hypothetical values are nested under `hypothetical` and labelled `basis: hypothetical` | Pass |
| Caller rate args | Non-what-if rate/tenor args are echoed in `ignoredArgs` | Pass |
| Alias schemas | `collateralId`/`collateral_id` are common fallback keys (`V3_HANDLER_ARG_KEYS`), so alias tool names can still express the handler argument even without a per-tool entry | Pass (LIEN-04 effectively resolved; Low note only) |

Trace: `get_lender_status` → `lenderReadoutExtras`, `lienSaleStatusForLot`; alias entries forward via `creditAliasInvoke`. No finding.
