# Stage 5 - Culling

Persona culls and replaces on value. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## Public surface

| Item | Source | Notes |
| --- | --- | --- |
| `manage_livestock action=sell` | `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` (`2720-...`) | live-head sale |
| `manage_livestock action=auction` | `registry-livestock-depth.ts:268-...` | ring sale |
| `send_to_processing` | `src/farmbench/tools/registry/markets.ts:1386-...` | processor receivable |
| `process_livestock` | `src/farmbench/tools/registry/animal-care.ts:1136` | on-farm processing |
| Cull class | `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` (`1495-...`) | state-derived |
| Sale gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`476-...`) | shared by sell/auction/processing |
| Cull price | `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead` (`148-167`), `#cullValueCents` (`90-110`) | catalog/condition basis |
| Genetics premium | `src/farmbench/engine/livestock-genetics.ts#geneticsBookValueAdjustment` (`725-775`) | used at auction only |

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Exposed | all four outlets registered once | pass | registry entries above | source-verified |
| Reachable | sale gate blocks clinical sickness, standstill, quarantine, withdrawal, certificate | pass | `livestockSaleGate` (`476-620`) | source-verified |
| Authority | caller price/commission/shrink marks ignored and echoed | pass | `registry-livestock.ts:2739-2752,2812-2823` | source-verified |
| Authority | cull class/lateness can only be made worse by the caller, never upgraded | pass | `2759-2780` | source-verified |
| Effective | state-derived cull class and price | pass | `cullClassForHerd`, `cullQuoteForHerd` (`2588-...`) | source-verified |
| Effective | genetics premium/discount applied on every outlet | **fail** - auction applies `geneticsBookValueAdjustment`; direct sale and processing price from `defaultCullPriceCentsPerHead` with no genetics term (F-BG-07) | `registry-livestock-depth.ts:167-183,336-345` vs `registry-livestock.ts:2533-2582` | source-verified |
| Effective | welfare premium applied consistently | **partial** - direct sale multiplies by `welfarePremiumMultiplier`; the auction action uses welfare only for transport (`registry-livestock-depth.ts:334-369`) | - | source-verified |
| Effective | deadstock rejected before cash | pass | `2849-2869` | source-verified |
| Effective | head-count integrity | pass | `2802-2808`, `2826-2832` | source-verified |
| Settled | sale proceeds post; processing books a receivable | pass | sale handler, `send_to_processing` | source-verified |
| Durable | head and value removed from the herd; movement record appended | pass | `removeHeadAndValue`, `appendHerdMovement` | source-verified |

## Trace

1. **Selection.** `sellLivestock` reads `head` (or the number of named `animalIds`), validates it against herd head, and resolves the per-head listed price from herd weight/condition (`liveSaleListedPriceCentsPerHead`, `2533-2582`).
2. **Quote.** `cullQuoteForHerd` derives the cull class and months late from persisted state; caller class/late values are accepted only when more pessimistic. The cull curve then prices the class, with a spent-hen catalog floor.
3. **Gate.** `liveHeadSaleGateBlock` runs the shared `livestockSaleGate` (sickness, arrival standstill, quarantine, material-vector episode, withdrawal, movement certificate), then checks scoped animal ids for existence and deadstock.
4. **Settlement.** Price is `procedureAdjustedSaleCents(...) * welfarePremiumMultiplier`, ring terms come from buyer standing, and cash or a receivable is posted; head and value leave the herd and a movement record is appended.
5. **Auction.** The auction action re-derives a book value from catalog meat price, weight, dressing share, condition and `geneticsBookValueAdjustment`, applies auction fees/shrink/reserve with seeded bids, and books the sale.
6. **Processing.** `send_to_processing` runs the same gate, checks processor capacity/slots, and books a weight-graded receivable collected on the pickup day.
7. **NAV.** Removing head and value lowers the livestock NAV bucket; proceeds hit cash/receivables.

## Notes

- The auction's book value is a separate formula from the direct sale's cull curve; the two outlets can quote different per-head values for the same animal (auction adds genetics, direct adds welfare).
- `cullClassForHerd` treats a caller `lamenessScore` as an input at the depth tool, but the direct sale quote path passes none.
