# Stage 1 — Identity and profile

Question: is the digester a manure-to-energy facility with the published constants, exposed state-derived, and does `get_enterprise_status` expose condition, head gate and settlement due date?

## Result

**Fully functional (source-verified).** The constants are single-authority exports in `src/farmbench/engine/diversified-enterprises.ts`, used by the build, settlement, status and observation paths rather than re-declared. No number is caller-supplied.

## Evidence matrix

| Check | Public tool / symbol | Exact source | Evidence class |
|---|---|---|---|
| Min herd gate = 100 | `DIGESTER_MIN_HEAD` | `diversified-enterprises.ts:289` (`export const DIGESTER_MIN_HEAD = 100`) | source-verified |
| Capital = 2,000,000¢ | `DIGESTER_CAPITAL_CENTS` | `diversified-enterprises.ts:315` | source-verified |
| Flat annual revenue = 1,000,000¢ | `DIGESTER_ANNUAL_REVENUE_CENTS` | `diversified-enterprises.ts:316` | source-verified |
| Flat-revenue flag | `BIOGAS_REVENUE_IS_FLAT` | `diversified-enterprises.ts:329` (`true`) | source-verified |
| Byproduct ids and rates | `DIGESTATE_PRODUCT_ID`, `DIGESTATE_KG_PER_HEAD_PER_SEASON` (10), `DIGESTATE_VALUE_CENTS_PER_KG` (2), `DIGESTATE_HANDLING_COST_CENTS_PER_KG` (1) | `diversified-enterprises.ts:319-322` | source-verified |
| State model | `DigesterState`, `DiversifiedEnterprisesState.digesters` | `diversified-enterprises.ts:263-278` (`id`, `installedYearIndex`, `installedDay`, `capitalCents`, `annualRevenueCents`, `decommissionLiabilityCents?`, `lastSettledYearIndex?`) | source-verified |
| Build publishes the profile | `build_digester` → `buildDigester` | `diversification.ts:361-384`; `diversified-enterprises.ts:1331-1462` (`data.annualRevenueCents`, `data.capitalCents`, `data.decommissionLiabilityCents`, `data.navDeltaCents`) | source-verified |
| Status exposes gate, condition, due day | `get_enterprise_status` → `digesterStatus` | `diversification.ts:465-600`, specifically `digesterStatus` at `diversification.ts:560-597` | source-verified |
| Status is state-derived | `get_enterprise_status` | `diversification.ts:561-586` reads `state.extendedSystems.diversified.digesters[0]`, `state.livestock` head sum, `state.structures` condition, `state.inventory` digestate lots | source-verified |
| Status exposes the flat flag | `digesterStatus.flatRevenue` | `diversification.ts:580` (`BIOGAS_REVENUE_IS_FLAT`) | source-verified |
| Settling tool exposes flat vs coproduct | `settle_biogas_revenue` | `diversification.ts:395-417` publishes `flatRevenue`, `annualRevenueCents`, `flatCashCents`, `digestateCoproductCents`, `coproductInventoryCents` | source-verified |

## Exact `digesterStatus` shape published by `get_enterprise_status`

`installed`, `digesterId`, `herdHead`, `requiredHead` (=100), `headShortfall` (=max(0,100−head)), `gateMet`, `flatRevenue` (true), `annualRevenueCents` (installed record or 1,000,000), `decommissionLiabilityCents`, `condition` (structure condition or null), `settlementDueDay` (365, see F-BG-05), `lastSettledYearIndex`, `digestateLots[{lotId, quantityKg, valueCents}]`, `enablingTool`.

## Notes

- `condition` is read from the `state.structures` record whose id equals the digester id (`diversification.ts:570-573`, `586`); the structure is created with `condition: 100` and can be lowered by `applyStructureWeatherDamage` (`infrastructure-assets.ts:1495`, storm path `events.ts:1189`), so the read is genuinely state-derived.
- The fixed seed / ruleset / opening state references for this audit are source reads: the standard opening is 60 `layer` head with 10,000,000¢ cash (`scenario.ts:205-217`, `80`, `766`), so the 100-head gate is **not** met at opening and `buy_livestock` is the first enabling step (see Stage 2).
- No runtime probe was executed; every claim in this stage is source-verified.