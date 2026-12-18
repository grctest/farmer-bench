# Stage 5 — Cross-instrument gates

**Stage verdict:** Partially functional (lien and covenant mechanics live; insurance-maintained sale gate missing). **Evidence class:** `source-verified`.

## Trace

| Field | Current source |
|---|---|
| Public tool / action | `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`; sale outlets (`sell_spot`, `sell_direct`, elevator, forward/marketing contracts, structures, power export). |
| Exact schema | Sale tools declare lot/contract ids and echo caller price keys in `ignoredArgs`; no sale tool declares an insurance/crop-covenant argument. |
| Handler / engine gate | `lender.ts#lienSaleGuard`, `#lienSaleStatusForLot`, `#covenantInputsFromState`, `#covenantResults`, `#checkLenderCovenants`, `#recordCollateralPledge`, `#recordLienRelease`; `insurance-engine.ts#cropPolicyActiveFor`. |
| Scheduler/Night caller | `finance/lending-night.ts#covenantsNight` calls `checkLenderCovenants(checked, clock, computeNav(checked).total)` on/after day 306. |
| Persisted state & invariants | `programsState.applications` markers (`COVENANT_BREACH_PREFIX`, `COVENANT_WAIVER_PREFIX`, `LENDER_CURE_BY_PREFIX`, `COVENANT_COLLATERAL_SALE_MARKER`), `funds` (`lender_spread_step_up_pts`); `invariants-extra.ts#assertProgramsState` bounds the cure window. |
| Observation | `get_lender_status` publishes covenant results; `namedDeadlines` publishes `nextCovenantCheckDay = COVENANT_CHECK_DAY` (`observe.ts#buildObservation`). |
| Ledger/NAV | Covenant remedy posts `professional_fees` debit / `cash` credit; scoring is lien-agnostic (pledged assets carry the same value in both bases). |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Lien gate at sales | `lienSaleGuard` is called by `market-system.ts#...` (line ~1561), `marketing-contracts.ts` (~1187), `perennial-blocks.ts` (~1182, ~1353), `structures.ts#structure sale`, `diversification.ts#powerExportLienBlock`, `animal-enterprises.ts`; refusal returns `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`. `LIEN_LOCK_MODE = 'memo_only'` leaves unpledged lots unsold-free. | source-verified |
| Covenant thresholds/day | `COVENANT_THRESHOLDS` = 500,000¢ working capital, 0.6 max debt/NAV, 1.2 min current ratio, 200,000¢ capex; `COVENANT_CHECK_DAY = 306`, `CURE_WINDOW_DAYS = 7` (cure-by day 313). Seven names include `insurance_maintained`. | source-verified |
| Insurance-maintained computed | `covenantInputsFromState` sets `insuranceMaintained: cropPolicyActiveFor(state, cropId)`; `covenantResults` breaches when false; `cropPolicyActiveFor` excludes cancelled/lapsed/wrong-crop policies when a `cropId` is supplied. | source-verified |
| No sale/payment outlet enforces it | `cropPolicyActiveFor` has exactly one caller (`covenantInputsFromState`), which is called only by `checkLenderCovenants` (no `cropId` → "any active policy") and the read-only `get_lender_status`. No sale tool passes a crop id; no `INSURANCE_NOT_MAINTAINED` code exists. The documented wrong-crop sale exclusion is unreachable. → **CI-E**. | source-verified |
| Insurance covenant has an economic consequence | At day 306 a missing policy breaches `insurance_maintained`, charging a waiver fee and a spread step-up; a clean record only removes markers (no score bonus). | source-verified |

## Open items

- **CI-E (High)** — add a sale/payment-outlet insurance-maintained gate keyed to the lot's crop, or correct the documentation if the covenant is intentionally Night-only. See `findings-and-fixes.md`.
