# Stage 6 — Observation and alerts

Question: do the digester status tool and `buildObservation` disclose the head gate, condition, settlement due day, digestate lot and the next enabling tool (`settle_biogas_revenue`, `apply_digestate`)?

## Result

**Partially functional (source-verified).** The head gate, condition, settlement due day and digestate lots are disclosed, and the observation slice reports the installed digester's real annual revenue (not the NAV delta). However, no observation or alert ever surfaces `apply_digestate` as the next enabling tool (F-BG-03), and `enablingTool` reports `buy_livestock` even when the head gate is already met (F-BG-04). No digester settlement-due or digestate-available alert exists.

## Evidence matrix

| Check | Public surface | Exact source | Evidence class |
|---|---|---|---|
| Status tool | `get_enterprise_status`, order 136, domain `markets`, phase `'*'` (read-only) | `diversification.ts:461-466`, `560-597` | source-verified |
| Head gate disclosed | `herdHead`, `requiredHead`, `headShortfall`, `gateMet` | `diversification.ts:575-579` | source-verified |
| Condition disclosed | `condition` from `state.structures` (`null` before install) | `diversification.ts:570-573`, `586` | source-verified |
| Flat-revenue flag | `flatRevenue: BIOGAS_REVENUE_IS_FLAT` | `diversification.ts:580` | source-verified |
| Settlement due date | `settlementDueDay: 365` (hardcoded; no enforcement — F-BG-05) | `diversification.ts:585` | source-verified |
| Settlement state | `lastSettledYearIndex` (null until first settlement) | `diversification.ts:587` | source-verified |
| Digestate lots | `digestateLots[{lotId, quantityKg, valueCents}]` from `state.inventory` | `diversification.ts:567-569`, `588-593` | source-verified |
| Next enabling tool | `enablingTool: digester === undefined ? 'buy_livestock' : 'settle_biogas_revenue'` — **never** `apply_digestate` | `diversification.ts:594-596` | source-verified (F-BG-03, F-BG-04) |
| Observation slice | `observe-views.ts` `energyExport` block appears when exportable kWh > 0 **or** a digester exists: `digesterAnnualRevenueCents` from the installed record, `digesters[]` with `settledThisYear` and `enablingTool:'settle_biogas_revenue'` | `observe-views.ts:2628-2671` | source-verified |
| Observation mislabel fixed | `digesterAnnualRevenueCents` = sum of installed `digester.annualRevenueCents` (omitted when none), not `digesterNavDeltaCents` | `observe-views.ts:2633-2644` | source-verified |
| `buildObservation` diversified summary | `diversified: {events, energySites, digesters, energySiteFieldIds, energyQuotes}` | `observe.ts:5509+`, `6380-6395` | source-verified |
| Weather signal | `energyWeather.solarMjToday` / `windMs` via `regimeWeatherForDay`; `observe-views.ts` `solarMjToday` | `diversification.ts:526-540`; `observe-views.ts:5695`; `calibrated-weather.ts:19` (`AMES_ANCHOR`) | source-verified |
| Alerts | no digester-settlement-due / digestate-available alert in `observe-alerts.ts` (keyword search returns none) | `observe-alerts.ts` | source-verified |
| Profit lever | `digester` lever listed with `tool:'build_digester'`, available when `livestock.length>0 || fields.length>0` | `profit-opportunities.ts:209-214`, `586-587` | source-verified |
| `apply_digestate` hint elsewhere | only as the `byproductSaleGate` refusal `enablingTool` when a digestate lot is offered to a sale outlet | `diversified-enterprises.ts:345-357` | source-verified |

## Observation gap detail

`digesterStatus` lists the digestate lots (`quantityKg`, `valueCents`) but the single `enablingTool` field is always `settle_biogas_revenue` once installed. There is no field that names `apply_digestate` as the next step even when a positive-quantity lot exists, and the `energyExport.digesters[]` slice does not carry the lot at all. `observe-alerts.ts` has no digestate or settlement-due alert. So an agent that never browses `get_inventory` can settle and then never learn that `apply_digestate` is the intended outlet (it only sees `apply_digestate` if it tries to sell the lot and gets `NOT_SELLABLE`).

## Weather note for this entity

`BIOGAS_REVENUE_IS_FLAT = true`, so solar radiation and wind do not scale the biogas payment by design. The weather signal still reaches observation (`energyWeather`) and the solar/wind generation paths, but for the digester it is explicitly informational.

No runtime probe was executed; every claim is source-verified.