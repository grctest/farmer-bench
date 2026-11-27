# Stage 03 — Pricing and settlement math and sale-outlet enumeration

**Verdict: Partial — guard live everywhere it is called; schema parity gap LIEN-01.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` | `engine/lender.ts#lienSaleGuard:661-669` → `#pledgedSaleAllowed:679-691` | `{allowed:false, code:'SALE_REQUIRES_LIEN_RELEASE', reason:'lender is co-payee on pledged proceeds'}` | S |
| Aliases `record_collateral_pledge`/`record_lien_release` registered and forward | `tools/registry/finance-credit.ts:1168-1186`, `creditAliasInvoke:83-93` | Both resolve canonical entries by name and reuse the same handler | S |
| Provider schemas admit the listed aliases | `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` at `132-166` covers `refinance_loan`, `request_credit`, `file_lender_package`, `enroll_insurance`; `pledge_collateral`/`release_lien`/aliases have **no entry** | `loanId`/`loan_id` read by `finance-credit.ts:680-681` but NOT in generated schema for pledge/release/alias tools → LIEN-01 | S |
| `SALE_REQUIRES_LIEN_RELEASE` registered code | `tools/tool-codes.ts:398` | Classified as domain rejection, not harness error | S |

## Complete trace — enumerated 16 live call sites (grep of `src/farmbench/**/*.ts`)

1. `tools/registry/markets.ts:140`
2. `tools/registry/markets.ts:562`
3. `tools/registry/markets.ts:742`
4. `tools/registry/markets-tool-sell-spot.ts:175`
5. `tools/registry/market-channels.ts:593`
6. `tools/registry/markets-specialty.ts:979`
7. `tools/registry/structures.ts:174`
8. `tools/registry/crop-animal-expansion.ts:608`
9. `tools/registry/leases.ts:754`
10. `tools/registry/machinery.ts:1519`
11. `tools/registry/machinery-auction.ts:164`
12. `tools/registry/machinery-auction.ts:419`
13. `tools/registry/manure.ts:80`
14. `tools/registry/logistics.ts:1370`
15. `tools/registry/diversification.ts:81` (`powerExportLienBlock`, used at `259,323`)
16. `engine/market-system.ts:1129` + `engine/perennial-blocks.ts:586` (engine-side sale paths; 17 literal calls when both counted)

- **Handler / engine mutation**: each site checks `lienSaleGuard(state.programsState?.applications ?? [], lotOrAssetId)` before any cash/inventory mutation; refusal returns specific code with `release_lien`/`pay_off_lien` hints.
- **Scheduler / Night caller**: `finance/lending-night.ts#covenantsNight` writes breach markers consumed by guards.
- **Observation / alert**: `get_lender_status` pledge rows (`finance.ts:1182-1188`).
- **Fix LIEN-01**: add `pledge_collateral`, `release_lien`, `record_collateral_pledge`, `record_lien_release`, `pay_off_lien` entries to `TOOL_ARG_KEYS_BY_NAME` with `loanId`/`loan_id` (and use `schemaWithExtraArgs` where a hand-written schema exists); add `rating`/`guaranteePct` to `get_lender_status` extras.
- **Evidence class**: S; no runtime probe.
