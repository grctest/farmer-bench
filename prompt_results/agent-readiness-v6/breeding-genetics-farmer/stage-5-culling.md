# Stage 5 — Culling

`manage_livestock action=sell|auction`, `send_to_processing`, and processor
queues; state-derived cull class/value, genetics premium/discount, standstill,
quarantine, withdrawal, movement certificate, welfare, fees, and all-outlet gate
parity.

## Verdict

**Partially functional** (source-verified; not runtime-probed).

- **Gate parity is real**: `livestockSaleGate` is called by all live outlets —
  `sellLivestock` (`registry-livestock.ts:2698`), `sellLivestockProduct`
  (`registry-livestock-sales.ts:424,1521`), `auction` and `processor_delivery`
  (`registry-livestock-depth.ts:286,529`), `cull_livestock`
  (`animal-care.ts:1307`), and `send_to_processing` (`markets.ts:2013`).
- Cull class and price are state-derived; caller price is ignored; a caller may
  only self-report a more-discounted class.
- **Defect:** the genetics premium/discount (`geneticsBookValueAdjustment`) is
  applied at auction, processor delivery and dairy milk only — live sale and
  `cull_livestock` ignore it (F-BG-08).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed — all outlets | Pass (with note) | `manage_livestock` `sell`/`auction`/`processor_delivery`; `send_to_processing`; `cull_livestock`; `sell_product`; `get_processor_queue`. `auction`/`processor_delivery` not in description (F-BG-05) | source-verified |
| Reachable — gates | Pass | `livestockSaleGate` checks clinical sickness, working-animal, arrival standstill, disease/bought-in quarantine, material vector, HPAI standstill/control zone, withdrawal via `saleGateForHerd`, deadstock, movement certificate, broiler maturity | source-verified |
| Executed — state-derived cull class/value | Pass | `cullQuoteForHerd` → `cullClassForHerd` + `cullPriceCurve`; `liveSaleListedPriceCentsPerHead`; `defaultCullPriceCentsPerHead`; caller `priceCentsPerHead`/`priceCentsPerKg`/`commissionBps`/`shrinkPct` echoed as ignored | source-verified |
| Executed — caller cull class only downgrades | Pass | `sellLivestock` accepts a caller `cullClass` only if `CULL_CLASS_DISCOUNT[caller] < stateDiscount`; never upgrades to prime | source-verified |
| Effective — genetics premium/discount | **Partial** | `geneticsBookValueAdjustment` at `auctionBookValueCentsPerHead`/auction (`registry-livestock-depth.ts:338,488`) and processor delivery; NOT in `sellLivestock`, `cull_livestock`, or `sellLivestockProduct` (F-BG-08) | source-verified |
| Effective — welfare/fees/transport | Pass | `herdWelfare` + `welfarePremiumMultiplier`; `transportWelfare`; `auctionFeeSchedule` + `auctionSale`; `procedureAdjustedSaleCents` | source-verified |
| Effective — head-count & book value | Pass | `removeHeadAndValue` / `livestockSaleBookValueEntries` settle removed book value; sale posts balanced ledger entries; movement record appended | source-verified |
| Observable — rejection cause | Pass | `enablingTool`, `blockedIds`, `withdrawalTicksRemaining`, `blockingTreatmentId`, `withdrawalCause`, `daysRemaining`, `pathogen`, `clinicalSick` | source-verified |
| Settled/durable | Pass | `postLedgerEntry` balanced; `finance.cashCents` updated; head removed; movement cap 256 | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tools/actions | `manage_livestock action=sell`, `action=auction`, `action=processor_delivery`; `send_to_processing`; `cull_livestock`; `sell_product`; `get_processor_queue` |
| Exact schema | `sell` accepts `head`/`headCount`, `animalIds`, `priceCentsPerHead` (ignored), `cullClass`, `monthsLate`; `send_to_processing` accepts `headCount`, `herdId`, `pickupDay`, `species` |
| Registration/availability | `manage_livestock` `available: livestock.length>0`; `send_to_processing` in `LIVESTOCK_ONLY_TOOLS`; `cull_livestock` animal-care |
| Handler | `sellLivestock`, `manageLivestockDepth` (auction/processor), `send_to_processing` in `markets.ts`, `cull_livestock` in `animal-care.ts`, `sellLivestockProduct` |
| Engine | `livestock-sale-gate.ts#livestockSaleGate`, `#procedureAdjustedSaleCents`; `livestock-cohorts.ts#saleGateForHerd`; `livestock-husbandry.ts#arrivalStandstill`; `livestock-breeding.ts#defaultCullPriceCentsPerHead`, `#cullValueCents`; `livestock-genetics.ts#geneticsBookValueAdjustment` |
| Night/scheduler | `send_to_processing` creates `processing` scheduled rows; processor pickup settles on due day; `advanceProcessingNight` |
| Persisted state | `herd.head`, `herd.valueCents`, `herd.movements`, `herd.individuals`, `state.genetics.records` (cull records, `status:'culled'`), `state.scheduled` |
| Invariants | `assertStateInvariants`; `HERD_MOVEMENT_CAP = 256`; `assertGenetics` |
| Observation/alert | `get_herd_status` withdrawal/standstill; `get_processor_queue`; alerts for quarantine/withdrawal |
| Ledger/NAV | `livestockSaleBookValueEntries`; auction `postLedgerEntry`; cull `recordSale`; proceeds via `cash`; NAV via `livestockNavValueCents` |
| Source symbols | `sellLivestock`, `manageLivestockDepth`, `sellLivestockProduct`, `livestockSaleGate`, `saleGateForHerd`, `arrivalStandstill`, `defaultCullPriceCentsPerHead`, `geneticsBookValueAdjustment` |

## Notes and gaps

- Gate parity is solid; **value parity** is not. The genetics
  premium/discount is a documented economic effect at auction/processor, yet a
  live sale or `cull_livestock` of the same animal ignores it (F-BG-08).
- `send_to_processing` refuses `feedlot` not-ready and unweighed swine/feedlot/
  broiler; `processorCapacityGate` bounds daily capacity.
- `manage_livestock action=auction` is reachable only if the agent guesses the
  action (not advertised) — F-BG-05.
- No runtime probe was run; see [verification.md](verification.md).
