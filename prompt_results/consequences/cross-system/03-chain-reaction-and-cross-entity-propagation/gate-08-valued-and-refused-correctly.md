# Gate 8 - Valued and refused correctly

**Verdict: PASS**

**Evidence class:** source-verified (gates and outlets read in `src/farmbench/engine/**` and `src/farmbench/tools/**`); committed-artifact (lien-guard outlet list in `lat.md/catalog.md`).

Every outlet traced consumes the same persisted truth. No weaker outlet was found that skips the gate, and no lot-level laundering path (split, relabel, donation, feed diversion, salvage, insurance or collateral) mints cash from a refused lot.

| Path | Sale/processing outlet | Gate consumed | Alternate/laundering outlet check |
|---|---|---|---|
| Animal -> herd/cohort | live, cull, processor, product | `livestockSaleGate` -> `LIVESTOCK_SALE_GATE_CODES`; `milkOutletBlock` for milk | donation/neighbour reuse `sharedOutletLotBlock`; collateral `collateralOutletLotDecision`; lien `lienSaleGuard` |
| Herd -> buyer/processor | `send_to_processing`, `sell_product`, `cull_livestock`, `manage_livestock sell` | `livestockSaleGate`; `processorDeliveryAcceptance`; `withProcessorSlotBooking` | finished goods through `finishedGoodSaleGate`; donation through the shared block |
| Wet grain -> bin/dryer/buyer | spot, elevator, direct, food bank | `effectiveGradeForLot` -> `settledLotPriceCents`; `bushelOnlyLotBlock`; `lotConsumptionBlock` | insurance/salvage/collateral are bushel-settling outlets on the same block; split retains the lot record |
| Broken machine -> missed window | field work (no product outlet) | capacity and resume gates only | machine sale auction gates (lien/lease) |
| Water -> soil -> crop | lot outlets when drought is active | `droughtOutletLotBlock` -> shared lot gate | `resolveDroughtOutlets` projects the same decision across seven outlets, advisory only |
| Air/drift -> neighbour | neighbour sale, named buyers | `getBuyerStanding`/`buyerStandingBlock`; `neighbourSaleBlock`; `communityTermsMultiplier` readout | `communityStandingMultiplier` only on the opt-in spray-standing flag; see F-03-03 |
| Shared people -> capacity | n/a (no settlement outlet) | availability gates | n/a |
| Storage/finance -> NAV | pledged asset sales | `lienSaleGuard` / `lienSaleStatusForLot` at spot, elevator, direct, livestock-product, donation and forced-sale disposal | `LIEN_LOCK_MODE` is `memo_only` for unpledged lots; a pledged asset is refused at the tool layer |

A failed grade reduces payable cash rather than relabelling the lot: `market-sale-paths.ts#saleRefusalFor` returns `CROP_QUALITY_REFUSED_CODE`, and `refusedSaleDisposal` sets payable to zero with an integer-cent disposal at every handler. Caller-supplied `grade`, `moisturePct`, `healthPct` and `priceCents` are attestation keys dropped and echoed by `runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`/`#callerAttestationIgnoredArgs`.

Caveat: the herd-replacement identity change can shed a confirmed episode before the outlet (F-03-01, Medium). That is a carrier-binding failure counted under gates 4, 5 and 9; the outlets themselves still read the gate they are given.
