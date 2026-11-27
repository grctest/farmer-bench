# Stage 05 — Cross-instrument gates

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` at sale outlets | `engine/lender.ts#lienSaleGuard:661-669`, `#pledgedSaleAllowed:679-691`; 16 call sites enumerated in the futures audit and re-verified here | Pledged unreleased lot refused with `release_lien` hint | S |
| Covenant day 306, thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢ | `lender.ts#COVENANT_CHECK_DAY = 306`, `#COVENANT_THRESHOLDS:80`, `#COVENANT_CHECK_DAY` consumer `800` | Night `covenantsNight` checks from day 306 (CA `finance-night.md`) | S/CA |
| Insurance-maintained requirement | `engine/insurance-engine.ts#createInsurancePolicy`, `#indemnityCents`, `#cropClaimReadiness`; `finance/insurance-night.ts#insuranceBillingNight` | Policies bill on premium day; claim readiness gates settlement | S/CA |

## Complete trace

- **Tool / handler**: `sign_marketing_contract`, `settle_elevator`, `sell_spot`, `sell_direct`, `sell_product` — all sale outlets route through the shared guard sites listed in stage 05 of the futures pack (same source reading).
- **Engine mutation**: `pledge_collateral`/`release_lien` in `tools/registry/finance-credit.ts:663,753`; aliases at `1168-1186` via `creditAliasInvoke`.
- **Night caller**: `finance/lending-night.ts#covenantsNight`, `finance/insurance-night.ts#insuranceBillingNight` (CA).
- **Persisted state / invariants**: `programsState.applications` marker set, `state.finance`, `state.insurance`.
- **Observation / alert**: `get_lender_status` (`finance.ts:1029-1188`) publishes `covenantBreached`, `covenants`, `pledgedCollateral`; `get_insurance_status` publishes policies/claims.
- **Ledger / NAV**: covenant breach markers price spread/step-up; insurance indemnity posts via ledger at year end.
- **Evidence class**: S/CA; no runtime probe. No forward-specific lien bypass found at signing or settlement.
