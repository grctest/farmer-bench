# Findings and fixes - 45 cull cow sale farmer

Verdict: **partial**. The `manage_livestock action=sell` cull path is real: state-derived class and lateness, an enforced standstill gate, transport welfare that changes proceeds and head, cash settlement and standing. But a second cull outlet bypasses the price curve, and the base price is an uncalibrated literal. Severities: **1 high, 7 medium, 4 low**. Source-only audit: runtime not re-probed.

## High

### H1 - `cull_livestock` bypasses the cull price curve
- Evidence: `cull_livestock` prices with `defaultCullPriceCentsPerHead` only (`src/farmbench/tools/registry/animal-care.ts:1048-1075`) and computes the cull class as an advisory (`:1105-1125`); `manage_livestock action=sell` applies `cullPriceCurve` and lateness (`src/farmbench/tools/livestock/registry-livestock.ts:2781-2810`).
- Effect: the same dairy cow pays 1.0x base at one outlet and 0.6x (or less when late) at the other.
- Fix: route `cull_livestock` through `sellLivestock` or call `cullPriceCurve` with the derived class/months.

## Medium

### M1 - The base cull price is an uncalibrated engine literal
- Evidence: `DEFAULT_CULL_PRICE_CENTS_PER_KG` (`src/farmbench/engine/livestock-breeding.ts:131-140`); no catalog row, provisional register entry or calibration band.
- Fix: move it to the catalog/provisional register with a band.

### M2 - The observation quote is not the settlement quote
- Evidence: `observe-views.ts:1120-1155` applies only the curve; settlement also applies welfare, procedure multipliers and the spent-hen floor (`registry-livestock.ts:2775-2810`); gate state is absent.
- Fix: share one quote function and add gate state.

### M3 - `cullQuoteForHerd` ignores its state argument
- Evidence: `registry-livestock.ts:2588-2620` uses `_state` only for the clock.
- Fix: read market/standing context or drop the parameter.

### M4 - `cull_livestock` hard-codes transport
- Evidence: `animal-care.ts:1010-1035` fixes standard/4h and echoes caller transport args; `sellLivestock` validates and uses caller condition/hours (`registry-livestock.ts:2868-2890`).
- Fix: accept transport terms or share the implementation.

### M5 - `counterpartyId` does not affect standing
- Evidence: standing is always read from `'livestock_buyer'` (`registry-livestock.ts:2815-2820`, `:2948-2955`).
- Fix: resolve standing from the named counterparty or drop the argument.

### M6 - Critical transport welfare does not block, and issues are not returned
- Evidence: `transportWelfare.violation` is recorded but the sale proceeds (`src/farmbench/engine/livestock-welfare.ts:378-384`; `registry-livestock.ts:2895-2920`); `issues` is omitted from the receipt (`:3020-3035`).
- Fix: refuse journeys above the welfare limit (or require override) and return the issues.

### M7 - `cull_livestock` records no buyer standing
- Evidence: `animal-care.ts:960-1130` never calls `recordSaleReputation`, unlike `registry-livestock.ts:2985-2995`.
- Fix: record standing on every economic sale.

## Low

### L1 - A zero settlement price is allowed
- Evidence: `priceCentsPerHead >= 0` passes validation (`registry-livestock.ts:2795-2800`).
- Fix: refuse non-positive proceeds by default.

### L2 - No ledger/ticket id in the receipt
- Evidence: `registry-livestock.ts:2996-3035`.
- Fix: return the posting ids.

### L3 - The advisory cull class is computed then unused at `cull_livestock`
- Evidence: `animal-care.ts:1105-1125`.
- Fix: use it (H1) or remove it.

### L4 - `get_auction_quote` uses a generic livestock price
- Evidence: `src/farmbench/tools/registry/quotes.ts:585-597`.
- Fix: use the herd's cull quote when a herdId is given.
