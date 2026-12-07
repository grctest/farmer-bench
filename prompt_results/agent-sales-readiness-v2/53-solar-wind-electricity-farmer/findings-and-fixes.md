# Findings and fixes - 53 solar / wind electricity farmer

Ranked Critical / High / Medium / Low. No Critical findings.

## High

### F53-1 - Decommission liability is booked but never settles at end of life

- **Severity:** High
- **Evidence class:** source-verified
- **Evidence:** `engine/diversified-enterprises.ts:616-644` posts `losses`/`accounts_payable` at conversion; the only cash leg is `registry/diversification.ts:721-739` (`retire_enterprise` target `energy`), capped by payable balance and cash (`:710-720, 764-770`).
- **Why it matters:** an agent is charged the liability in equity at conversion but can hold the asset forever without ever paying it; divesting may pay only part (`unpaidDecommissionCents`). There is no end-of-life trigger anywhere in the 365-day horizon.
- **Exact fix:** add a Night/end-of-life settlement in the diversified-enterprises system (or an asset-condition-driven write-off) that debits `accounts_payable` and credits `cash` (or records an unpaid obligation) when a site reaches its decommission condition, and publish the due day in `get_enterprise_status`.
- **Positive regression:** convert a field, age the structure to failure, run Night, assert cash decreased by the bounded liability and `accounts_payable` cleared once.
- **Negative regression:** convert, then call `retire_enterprise`; assert the liability is not debited twice and `unpaidDecommissionCents` is disclosed when cash is short.

### F53-2 - Full-horizon weather settlement is available immediately

- **Severity:** High
- **Evidence class:** source-verified
- **Evidence:** `ENERGY_SETTLEMENT_DAYS = 365` (`engine/diversified-enterprises.ts:281`) is summed regardless of clock day (`:744-757`; `registry/diversification.ts:269-284`), and the once-per-year guard only needs `lastSettledYearIndex !== clock.yearIndex` (`:774-785`).
- **Why it matters:** an agent can convert and settle on day 1 and collect a whole year of weather-derived revenue without experiencing a season, then repeat next year.
- **Exact fix:** prorate the weather sum by elapsed days in the year (or gate settlement to a due day / end phase) and refuse early settlement with a specific code plus `enablingTool`.
- **Positive regression:** settle on day 1; assert refused or prorated to one day of radiation.
- **Negative regression:** settle on day 365; assert the full sum, once, and `ALREADY_SETTLED` on retry.

## Medium

### F53-3 - Contracted floor guarantees cash independent of resource

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` (`engine/diversified-enterprises.ts:108`) applied as `annualRevenue * 0.4 * contractedShare` with `contractedShare` 0.5 (`:820-828`).
- **Why it matters:** even a zero-generation or fully degraded site pays 20% of nominal annual revenue, so weather and condition cannot drive revenue to zero.
- **Exact fix:** scale the floor by resource/condition factor, or justify and document the floor as an explicit contract term in `lat.md/enterprise-economics.md`.
- **Positive regression:** force zero solar and condition 0; assert payment is zero (or the documented floor).
- **Negative regression:** normal resource; assert the floor does not override a higher market leg.

### F53-4 - No Night/due-day settlement; missed years are silently lost

- **Severity:** Medium
- **Evidence class:** source-verified
- **Evidence:** the only caller of `settleEnergyContracts` is `registry/diversification.ts:281`; `lastSettledYearIndex` advances only on a successful call (`engine/diversified-enterprises.ts:879-899`).
- **Why it matters:** an agent that does not call the tool in a year loses that year's revenue with no deadline or opportunity alert.
- **Exact fix:** add a due-day settlement sweep (or a `profit-opportunities` entry with a deadline and enabling tool) so the year settles or the agent is warned.
- **Positive regression:** pass the due day without a call; assert a notice/opportunity names `settle_energy_contracts`.
- **Negative regression:** explicit call still settles once and not twice.

## Low

### F53-5 - Fallback arg key `site` is not accepted by the conversion handler

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `tools/input-schema-fallbacks.ts:97` lists `convert_field_to_energy: ['technology', 'site']`, but the handler reads `fieldId`/`field_id` (`registry/diversification.ts:238`) and the hand-written schema requires those.
- **Why it matters:** a provider that emits `site` is silently refused as `UNKNOWN_FIELD`.
- **Exact fix:** change the fallback key to `fieldId` or add `site` to `stringArgAny` in the handler.
- **Positive regression:** call with `site` and assert the field converts.
- **Negative regression:** call with an unknown field id and assert `UNKNOWN_FIELD`.

### F53-6 - Advisory NAV delta can double-count the structure resale

- **Severity:** Low
- **Evidence class:** source-verified
- **Evidence:** `energyNavDeltaCentsPerAcre` adds resale and subtracts capital (`engine/diversified-enterprises.ts:384-400`), while conversion already adds `resaleValueCents = capital * 0.6` to `structures` (`:675-685`).
- **Why it matters:** the reported `navDeltaCents` is an advisory figure that may not match the persisted NAV change.
- **Exact fix:** derive the advisory from the same persisted structure/resale and payable values, or label it explicitly as a marginal figure.
- **Positive regression:** assert advisory equals the actual NAV fold delta after conversion.
- **Negative regression:** no NAV change from reading the advisory.
