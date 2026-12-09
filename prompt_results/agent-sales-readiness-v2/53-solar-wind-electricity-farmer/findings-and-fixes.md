# Findings and fixes - 53 solar / wind electricity farmer

Ranked Critical / High / Medium / Low. No Critical findings.

Enhancement pass (source re-verification only, no runtime probe): every finding below was re-derived from current source. Dispositions are listed in the summary at the end.

Fix assessment: F53-1 must be coordinated with the digester decommission fix (report 55, F55-5) under one lifecycle owner; F53-2 and F53-5 are valid as written; F53-3's fix is valid but should document the floor if it is an intended contract term; F53-4's fix should target the missing deadline/Night sweep (the opportunity entry already exists); F53-6's fix is valid.

## High

### F53-1 - Decommission liability is booked but never settles at end of life

- **Severity:** High
- **Evidence class:** source-verified
- **Evidence:** `engine/diversified-enterprises.ts:616-644` posts `losses`/`accounts_payable` at conversion; the only cash leg is `registry/diversification.ts:721-739` (`retire_enterprise` target `energy`), capped by payable balance and cash (`:710-720, 764-770`).
- **Why it matters:** an agent is charged the liability in equity at conversion but can hold the asset forever without ever paying it; divesting may pay only part (`unpaidDecommissionCents`). There is no end-of-life trigger anywhere in the 365-day horizon.
- **Exact fix:** add a Night/end-of-life settlement in the diversified-enterprises system (or an asset-condition-driven write-off) that debits `accounts_payable` and credits `cash` (or records an unpaid obligation) when a site reaches its decommission condition, and publish the due day in `get_enterprise_status`.
- **Positive regression:** convert a field, age the structure to failure, run Night, assert cash decreased by the bounded liability and `accounts_payable` cleared once.
- **Negative regression:** convert, then call `retire_enterprise`; assert the liability is not debited twice and `unpaidDecommissionCents` is disclosed when cash is short.
- Re-verified: `src/farmbench/engine/diversified-enterprises.ts:616-644` (booking) and `src/farmbench/tools/registry/diversification.ts:699-771` (disposal-only cash) are unchanged; a `decommission` grep finds no third posting path. The fix collides with the digester decommission fix (report 55, F55-5): both must discharge through one lifecycle owner, not per-entity postings.

### F53-2 - Full-horizon weather settlement is available immediately

- **Severity:** High
- **Evidence class:** source-verified
- **Evidence:** `ENERGY_SETTLEMENT_DAYS = 365` (`engine/diversified-enterprises.ts:281`) is summed regardless of clock day (`:744-757`; `registry/diversification.ts:269-284`), and the once-per-year guard only needs `lastSettledYearIndex !== clock.yearIndex` (`:774-785`).
- **Why it matters:** an agent can convert and settle on day 1 and collect a whole year of weather-derived revenue without experiencing a season, then repeat next year.
- **Exact fix:** prorate the weather sum by elapsed days in the year (or gate settlement to a due day / end phase) and refuse early settlement with a specific code plus `enablingTool`.
- **Positive regression:** settle on day 1; assert refused or prorated to one day of radiation.
- **Negative regression:** settle on day 365; assert the full sum, once, and `ALREADY_SETTLED` on retry.
- Re-verified: `src/farmbench/tools/registry/diversification.ts:268-284` sums days 1..365 through `regimeWeatherForDay` before calling the engine; no clock-day term appears. Fix is valid as written.

## Medium

### F53-3 (Medium, corrected: floor arithmetic) - Contracted floor guarantees cash independent of resource

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` (`engine/diversified-enterprises.ts:108`) applied as `annualRevenue * 0.4 * contractedShare` with `contractedShare` 0.5 (`:820-828`).
- **Why it matters:** even a zero-generation or fully degraded site pays 20% of nominal annual revenue, so weather and condition cannot drive revenue to zero.
- **Exact fix:** scale the floor by resource/condition factor, or justify and document the floor as an explicit contract term in `lat.md/enterprise-economics.md`.
- **Positive regression:** force zero solar and condition 0; assert payment is zero (or the documented floor).
- **Negative regression:** normal resource; assert the floor does not override a higher market leg.
- Correction: the zero-resource floor is **40%**, not 20%. When `kwhGenerated = 0`, `contractedShare` is set to 1 (`src/farmbench/engine/diversified-enterprises.ts:822-823`), so `floorCents = annualRevenue * 0.4`. The 20% figure only applies when generation is positive and half of it is exported. The guarantee is therefore stronger than the original report said; severity stays Medium because per-acre capital payback is 7.5-8.75 years (`:379-382`), beyond the 365-day horizon.

### F53-4 (Medium, corrected: opportunity alert exists) - No Night/due-day settlement; missed years are silently lost

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** the only caller of `settleEnergyContracts` is `registry/diversification.ts:281`; `lastSettledYearIndex` advances only on a successful call (`engine/diversified-enterprises.ts:879-899`).
- **Why it matters:** an agent that does not call the tool in a year loses that year's revenue with no deadline or opportunity alert.
- **Exact fix:** add a due-day settlement sweep (or a `profit-opportunities` entry with a deadline and enabling tool) so the year settles or the agent is warned.
- **Positive regression:** pass the due day without a call; assert a notice/opportunity names `settle_energy_contracts`.
- **Negative regression:** explicit call still settles once and not twice.
- Correction: a profit-opportunity entry **does** exist once an energy site (or digester) is present (`src/farmbench/engine/profit-opportunities.ts:350-355, 636-641`), so "no opportunity alert" is stale. What remains true: no deadline, no Night sweep, and a skipped year is lost because the year guard only advances on success. The fix should therefore target the deadline/sweep, not the opportunity entry.

## Low

### F53-5 - Fallback arg key `site` is not accepted by the conversion handler

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `tools/input-schema-fallbacks.ts:97` lists `convert_field_to_energy: ['technology', 'site']`, but the handler reads `fieldId`/`field_id` (`registry/diversification.ts:238`) and the hand-written schema requires those.
- **Why it matters:** a provider that emits `site` is silently refused as `UNKNOWN_FIELD`.
- **Exact fix:** change the fallback key to `fieldId` or add `site` to `stringArgAny` in the handler.
- **Positive regression:** call with `site` and assert the field converts.
- **Negative regression:** call with an unknown field id and assert `UNKNOWN_FIELD`.
- Re-verified: `src/farmbench/tools/input-schema-fallbacks.ts:97` and `src/farmbench/tools/registry/diversification.ts:229-244` are unchanged.

### F53-6 (Low, corrected: the mismatch is first-year revenue) - Advisory NAV delta can double-count the structure resale

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `energyNavDeltaCentsPerAcre` adds resale and subtracts capital (`engine/diversified-enterprises.ts:384-400`), while conversion already adds `resaleValueCents = capital * 0.6` to `structures` (`:675-685`).
- **Why it matters:** the reported `navDeltaCents` is an advisory figure that may not match the persisted NAV change.
- **Exact fix:** derive the advisory from the same persisted structure/resale and payable values, or label it explicitly as a marginal figure.
- **Positive regression:** assert advisory equals the actual NAV fold delta after conversion.
- **Negative regression:** no NAV change from reading the advisory.
- Correction: the advisory is `resale + annualRevenue - capital - decommission` (`:394-399`); the persisted NAV change is `resale - capital - decommission` (structure `+resale` at `:683`, cash `-capital`, payable `-decommission`). The two differ by exactly one year of `annualRevenueCents`; the resale is counted once in each, not twice. The finding stands as a mislabeled advisory, with a more precise cause.

## New findings (enhancement pass)

### NEW-01 (High) - Structure sale can strip an energy site's structure without retiring the site; the energy retire path pays no resale proceeds

- **Severity:** High
- **Evidence class:** source-verified
- **Evidence:** `structureInUse` (`src/farmbench/tools/registry/structures.ts:51-115`) gates a structure sale on inventory storage, a diesel delivery, herd housing, machine lay-up and active work orders, but never on `extendedSystems.diversified.energySites` (or digesters). `sell_structure` (`:133-260`) then removes the structure and posts the condition-scaled resale proceeds. Settlement defaults a missing structure to condition 100 (`src/farmbench/engine/diversified-enterprises.ts:807-808`), so the energy site keeps settling annual revenue and crediting the export meter while the field stays stamped `energyUse`. In the other direction, the energy branch of `retire_enterprise` removes the site, structures and `energyUse` but posts no structure resale proceeds at all (`src/farmbench/tools/registry/diversification.ts:699-771`), unlike the digester branch, which pays `diversifiedDisposalProceedsCents` (`:773-865`; `src/farmbench/engine/diversified-enterprises.ts:419-431`).
- **Why it matters:** an agent can sell the installation structure for 60% of capital and keep the full revenue stream plus the decommission-liability record, or divest through `retire_enterprise` and forfeit the structure NAV with no cash. The two exit paths disagree on both asset and liability accounting.
- **Exact fix:** add energy/digester ids to the structure occupancy gate so `sell_structure` refuses with `enablingTool: retire_enterprise`; and in the energy branch of `retire_enterprise`, credit `diversifiedDisposalProceedsCents(state, site.id)` to cash/other_income before discharging the payable, mirroring the digester branch.
- **Positive regression:** `sell_structure` on an energy installation id returns `PRECONDITION_FAILED` naming `retire_enterprise`; `retire_enterprise` target `energy` increases cash by the condition-scaled resale minus the bounded decommission payment.
- **Negative regression:** a non-enterprise structure still sells normally; the decommission payable is not debited twice and `unpaidDecommissionCents` is still reported when cash is short.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| F53-1 | Confirmed | High; booked at conversion, disposal-only cash, no end-of-life owner |
| F53-2 | Confirmed | High; 365-day sum independent of clock day |
| F53-3 | Corrected | Medium; zero-resource floor is 40%, not 20% |
| F53-4 | Corrected | Medium; profit-opportunity entry exists, deadline/Night sweep still missing |
| F53-5 | Confirmed | Low; `site` fallback vs `fieldId` handler |
| F53-6 | Corrected | Low; advisory differs from persisted NAV by first-year revenue, not double-counted resale |
| NEW-01 | New | High; structure-sale desync and missing resale proceeds on energy divestiture |

Counts: confirmed 3 / corrected 3 / invalidated 0 / new 1. No finding was invalidated; none was runtime-probed (runtime not re-probed).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ENERGY-STRUCT` - Energy/digester structures cannot be sold from a live site; retire pays resale once. Source: `tools/registry/structures.ts; tools/registry/diversification.ts`. Test: `tests/unit/engine/enh-energy-structure-sale.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
