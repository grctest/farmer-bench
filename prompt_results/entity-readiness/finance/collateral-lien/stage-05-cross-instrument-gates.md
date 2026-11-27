# Stage 05 — Cross-instrument gates

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Lien gate at every sale outlet | 16 live call sites enumerated in stage 03 | Pledged, unreleased asset → `SALE_REQUIRES_LIEN_RELEASE` with `release_lien` | S |
| Covenant thresholds | `lender.ts#COVENANT_THRESHOLDS:80`, `#COVENANT_CHECK_DAY:88` | 500,000¢ working capital / 0.6 debt-to-NAV / 1.2 current ratio / 200,000¢ capex | S |
| Insurance maintained | `engine/insurance-engine.ts#createInsurancePolicy`, `#cropClaimReadiness`; `finance/insurance-night.ts#insuranceBillingNight` | Policy required for claim; lapse/cancel blocks settlement | S/CA |
| Livestock product sale coverage | `tools/livestock/**` has no `lienSaleGuard` call (grep), but `finance-credit.ts:690-704` resolves collateral only to `machine, structure or lot` | No known pledge bypass through livestock products | S |

## Complete trace

- **Tool / handler**: sale tools enumerated in stage 03; pledge/release in `finance-credit.ts`.
- **Engine mutation**: only after guards pass; `lienSaleGuard` is fail-closed when pledged and no release marker.
- **Night caller**: `covenantsNight`, `insuranceBillingNight`.
- **Observation / alert**: `get_lender_status` `covenantBreached` + pledged rows; `get_insurance_status`.
- **Ledger / NAV**: sale postings are lien-aware; scoring is intentionally lien-agnostic (LC-16, CA `scoring.md#NAV and outcomes`).
- **Evidence class**: S/CA; no runtime probe.
