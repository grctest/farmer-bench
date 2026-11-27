# Stage 05 — Cross-instrument gates

**Verdict: Partial (gates live at sale outlets; futures close itself is not sale-gated).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` at sale call sites | `engine/lender.ts#lienSaleGuard` at `661-669`, `#pledgedSaleAllowed` at `679-691`; tool call sites enumerated below | Pledged, unreleased collateral is refused with the specific code and `enablingTool:'release_lien'` | S |
| Covenant day 306 and thresholds | `engine/lender.ts#COVENANT_CHECK_DAY = 306`, `#COVENANT_THRESHOLDS` at `80`, `#LENDER_COVENANTS` at `66`, `#GUARANTEE_FEE_BPS = 150` at `983` | Seven covenants checked from day 306; 500,000¢ / 0.6 / 1.2 / 200,000¢ bands | S |
| Insurance-maintained requirement | `engine/insurance-engine.ts#createInsurancePolicy` / `#indemnityCents`; `finance-night.ts#insuranceBillingNight` | Insurance obligations bill at `premiumDueDay`; separate financial gate, not a futures-close gate | S/CA |

## Complete trace

- **Enumerated `lienSaleGuard` call sites (S, grep of `src/farmbench/**/*.ts`)**: `tools/registry/markets.ts:140,562,742`; `tools/registry/markets-tool-sell-spot.ts:175`; `tools/registry/market-channels.ts:593`; `tools/registry/markets-specialty.ts:979`; `tools/registry/structures.ts:174`; `tools/registry/crop-animal-expansion.ts:608`; `tools/registry/leases.ts:754`; `tools/registry/machinery.ts:1519`; `tools/registry/machinery-auction.ts:164,419`; `tools/registry/manure.ts:80`; `tools/registry/logistics.ts:1370`; `tools/registry/diversification.ts:81` (`powerExportLienBlock`); `engine/market-system.ts:1129`; `engine/perennial-blocks.ts:586`.
- **Availability / registration**: `pledge_collateral`, `release_lien`, `pay_off_lien`, aliases `record_collateral_pledge`/`record_lien_release` in `tools/registry/finance-credit.ts` (aliases at `1168-1186`, forwarding via `creditAliasInvoke` at `83-93`).
- **Engine mutation**: covenant breach markers written by `engine/lender.ts#covenantRemedy` and Night `finance/lending-night.ts#covenantsNight` (`finance.md` CA).
- **Observation / alert**: `get_lender_status` publishes `covenantBreached`, `covenants`, `pledgedCollateral`, `lienRelease` (`tools/registry/finance.ts:1133-1188`).
- **Finding**: `close_position` (`tools/registry/markets.ts:980`) and `enforceFuturesMaintenance` (`market-system.ts:980`) settle cash without consulting `lienSaleGuard`. This is defensible (cash settlement of a position is not an asset sale), but the prompt's "gate at every relevant sale or payment outlet" is only partially met: the cash payout of a pledged position's proceeds is not marked. Recommend tracing collateral pledges on the `margin` asset if the policy intends a full lien gate. Evidence S.
- **Evidence class**: S; no runtime probe.
