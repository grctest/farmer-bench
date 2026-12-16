# Stage 3 — Replacement sourcing

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `buy_livestock` and reared replacements use honest baselines, cap housing, post cash and genetics, and add productive head?

## Trace

| Element | Value |
|---|---|
| Public tool | `buy_livestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, line 1820) |
| Handler | `registry-livestock.ts` wrapper for dairy pricing (`dairyReplacementValuation` at 3465), then `buyLivestockFromSales` |
| Engine | `src/farmbench/engine/housing.ts#checkHousingCapacity` (668), `#HOUSING_KINDS` (29), `#HOUSING_FULL` (66); species caps `HERD_CAPACITY_CAPS`; `purchaseLactationDay`; starter feed reserve booked to inventory at nominal value |
| Caller fields | first-dairy-herd `lactating`/`lactationDay` stripped and echoed; restocking an existing herd preserves shared lactation state |
| Persisted state | herd head/value, genetics records, housing occupancy
| Observation | purchase result with `ignoredArgs`
| Ledger/NAV | cash debit; livestock/inventory debits
| Invariant | `assertLivestock`, housing capacity
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
