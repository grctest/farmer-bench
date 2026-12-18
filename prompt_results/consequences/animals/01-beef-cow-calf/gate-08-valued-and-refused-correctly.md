# Gate 8 - Valued and refused correctly

Verdict: **PARTIAL.** Every live-animal outlet consumes the authoritative sale gate (clinical
sickness, standstill, quarantine, material vector, control zone, withdrawal, deadstock, certificate,
maturity) and a beef butcher can refuse a sick or withdrawn cow. Valuation is uneven: the live cull
uses cull class + welfare + procedure history, the auction ignores cull class, `process_livestock`
books full catalog value regardless of grade, and `sell_product` applies a species-wide welfare
multiplier instead of the lot's source herd.

## Trace tuple - `beef_cow_calf`

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=sell`; `cull_livestock`; `manage_livestock_depth` auction (`manage_livestock action=auction`); `send_to_processing`; `process_livestock`; `sell_product`; donation (`donate`); `pledge_collateral` [source-verified] |
| Registration/availability predicate | Livestock domain active; `sell_product`/`send_to_processing` herd-gated [source-verified] |
| Handler | `registry-livestock.ts#sellLivestock`/`#liveHeadSaleGateBlock`/`#cullQuoteForHerd`; `animal-care.ts#cull_livestock`/`#process_livestock`; `registry-livestock-depth.ts#manageLivestockDepth` auction branch; `markets.ts#send_to_processing`; `registry-livestock-sales.ts#sellLivestockProduct`; `community.ts#neighbourSaleBlock`/`#resolveDonationLot` [source-verified] |
| Engine mutation | Head removal via `removeHeadAndValue`; lot creation via `process_livestock`; inventory consumption via `sell_product`; sale/death movements |
| Scheduler/Night caller | Processor pickup items settle on Night (`markets.ts#settleDueProcessing` in `market-system.ts`); the rest settle in the call |
| Persisted state | `valueCents`, `weanedHead`, inventory lots (grade, `processingQuality`, provenance), `movements`, `treatments`, `disease`, `processorDeliveryUsage`/`processorSlotLedger`, `marketSalePaths.counterpartyStanding`, `programsState` pledges |
| Observation/alert | Sale rejection data carries `reason`, `enablingTool`, `withdrawalCause`, `blockedIds`, `cullClass`, `welfareScore`, `ignoredArgs` [source-verified] |
| Recovery action | Withdrawal wait, certificate issue, quarantine release, standstill status, dispose deadstock, feed immature batch [source-verified] |
| Buyer/disposal gate | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`; `lotFoodSafetyBlock`; `lotGradeHoldQuarantineBlock`; `livestockLotWithdrawalBlock` [source-verified] |
| Ledger/NAV settlement | `livestockSaleBookValueEntries` (proceeds debit, livestock/inventory credit, losses/margin); `cull_livestock` -> `recordSale`; `sell_product` -> `postLedgerEntry` [source-verified] |
| Evidence class | Source-verified; no runtime probe |

## Outlet-by-outlet truth consumption

| Outlet | Head removal | Price basis | Welfare/grade | Gate |
|---|---|---|---|---|
| `manage_livestock action=sell` | Yes | `cullQuoteForHerd` (weight x condition x cull curve) | welfare premium multiplier + procedure multiplier | `liveHeadSaleGateBlock` |
| `cull_livestock` | Yes | `defaultCullPriceCentsPerHead` (weight x condition), transport multiplier | welfare only through transport; `cullClass` advisory | `liveHeadSaleGateBlock` |
| Auction | Yes | catalog meat price x live weight x 0.74 x condition x genetics | welfare premium multiplier; **no cull class, no beef grade** | sale gate |
| `send_to_processing` | Yes | `cullQuoteForHerd` per head for beef | welfare/transport multiplier; processor standing; **`calfCullGrade` is a label only** | sale gate + delivery acceptance |
| `process_livestock` | Yes | full catalog `cull-cow` 140,000c/head or `beef-calf` 150,000c/head | grade stamped on the lot, applied only later at sale | sale gate |
| `sell_product` | matching cull only | catalog base x grade x welfare x certification | grade from lot; welfare from all live herds of the species | lot hold + withdrawal + residue |
| Donation | via lot consumption | zero cash | shared `lotConsumptionBlock` | same hold/residue gate |
| Collateral | n/a | no livestock branch; lots need a warehouse receipt | lot outlet decision | lien tracked after pledge |

## Refusals that work

- `CLINICAL_SICK` is read only from the persisted `clinicalSick` flag; no caller health/grade label clears it (`livestock-health.ts#isClinicallySick`).
- `QUARANTINE_BLOCK` for disease, `quarantineUntilDay` and material-vector episodes.
- `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL` from persisted treatment records; `withdrawalCleared` caller flags are ignored (`IGNORED_MOVEMENT_CLEAR_FLAGS`).
- `STANDSTILL_BLOCK` for arrival standstill and reportable radius; `CONTROL_ZONE_BLOCK` for HPAI zone.
- `DEADSTOCK_NOT_SALEABLE` from persisted dead individuals; `CERTIFICATE_REQUIRED` when a purchase movement has no certificate; `IMMATURE_BATCH` for broilers only.
- A processor refuses a welfare score below `WELFARE_MINIMUM_STANDARD` (50).

## Valuation refutations

- Beef `cullClassForHerd` ignores disease, health and lameness (generic tail), so a sick but
  condition-3 cow quotes `prime` (FB-14).
- Auction book value ignores cull class, so an open barren cow auctions at prime-like value.
- `process_livestock` mints the lot at catalog value, not the grade-adjusted value (FB-07).
- `sell_product` welfare is the head-weighted average of all live herds of the species, and processed
  beef lots lose the welfare stage entirely; only `meat-chicken` carries `processingQuality`
  (FB-13).
- `pledge_collateral` advertises livestock collateral but `resolveCollateralValueCents` has no herd
  branch; conversely a pledged cull-cow lot can be sold through `sell_product` with no lien check
  (FB-05).
