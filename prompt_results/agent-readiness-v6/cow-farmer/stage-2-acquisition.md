# Acquisition — cow farmer

**Verdict: Fully functional for technical acquisition — economics unproven (COW-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `buyLivestock` (`registry-livestock-sales.ts`) `dairy_cow`/`beef_cow_calf`/`feedlot`, `order_input`, `manage_forage`, `manage_pasture` | aliases + schemas live | source-verified |
| Reachable | housing capacity, cash, delivery | live | source-verified |
| Executed | purchase age defaults + starter reserves | wave-1 fix live | source-verified |
| Work orders | forage activation path | live | source-verified |
| Economics | no cattle-only margin | COW-01 | committed-artifact |

## Trace

Purchase, delivery, housing and forage activation are live with candidate-derived reserves and age defaults. No profitability claim (COW-01).

## How to fix

Add cattle-only seed drivers with positive NAV assertions.
