# Gate 08 - Valued and refused correctly

**Verdict: Partial** (source-verified)

Every live-animal and livestock-product outlet traces through one `livestockSaleGate`, and donation/neighbour/insurance/collateral/feed outlets share `sharedOutletLotBlock`. Three refusals are incomplete: egg lots are not held after collection (F-04-06), a prevalence-only disease is not quarantined (F-04-12), and a material episode can be shed by herd replacement (F-04-05).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `sell_product`, `send_to_processing`, `manage_livestock action=sell`, `cull_livestock`, `manage_livestock action=auction/processor_delivery`, `donate`, `clear_honey_residue`, `dispose_contaminated_eggs` |
| Registration and availability predicate | `sell_product`/`send_to_processing` gated by `LIVESTOCK_ONLY_TOOLS` until the livestock domain exists (product sale also opens for value-added inventory); `cull_livestock` and `manage_livestock` require the livestock domain |
| Handler | `registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/tools/registry/markets.ts` `send_to_processing`; `registry-livestock.ts#sellLivestock`, `#liveHeadSaleGateBlock`; `src/farmbench/tools/registry/animal-care.ts#animalCareEntries`; `registry-livestock-depth.ts` auction/processor delivery; `src/farmbench/engine/community.ts#resolveDonationLot` |
| Engine mutation | Gate is read-only except `postEvasionFine`; sale removes head/value via `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` and posts ledger entries
| Scheduler/Night caller | `src/farmbench/engine/market-system.ts#settleDueProcessing`; Night herd tick for mortality
| Persisted state | `HerdState.disease`, `treatments`, `clinicalSick`, `quarantineUntilDay`, `materialVectorEpisodeIds`; `InventoryLotState.grade/quarantined/lotHoldUntilTick/residueTestResult`; `FarmState.healthEpisodes`; `extendedSystems.livestockEvasionFines` |
| Observation/alert | Sale refusals publish `code`, `reason`, `enablingTool`, withdrawal cause; `get_food_safety_status`; lot badge `lienSaleStatusForLot` |
| Recovery action | Treat/vet/quarantine/dispose/regrade; lien release for pledged lots
| Buyer/disposal gate | `livestockSaleGate` (`CLINICAL_SICK`, `STANDSTILL_BLOCK`, `CONTROL_ZONE_BLOCK`, `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`, `WITHDRAWAL_ACTIVE`, `COHORT_MIXED_WITHDRAWAL`, `TRACEABILITY_INCOMPLETE`, `DEADSTOCK_NOT_SALEABLE`, `CERTIFICATE_REQUIRED`, `IMMATURE_BATCH`, `ANIMAL_NOT_FOUND`); `lotFoodSafetyBlock`; `livestockResidueTest`; `livestockLotWithdrawalBlock`; `sharedOutletLotBlock`; `apiarySaleBlocked`
| Ledger/NAV settlement | Proceeds to cash/receivables; book value removed; evasion fine to `fines`/cash/`accounts_payable`; residue fine to `fines`; refusal pays zero |
| Exact source symbol | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool` |
| Evidence class | source-verified |

## Proof

- **One authority**: the seven call sites are auction (`registry-livestock-depth.ts`), processor delivery (`registry-livestock-depth.ts`), product sale (`registry-livestock-sales.ts#livestockProductGateBlock`), scheduled pickup (`registry-livestock-sales.ts`), live cull (`registry-livestock.ts#liveHeadSaleGateBlock`), `cull_livestock` (`animal-care.ts`) and `send_to_processing` (`markets.ts`). No live outlet was found that removes head without it.
- **Order is deliberate**: clinical sickness first (nothing can clear it by a grade), then arrival standstill, herd quarantine, bought-in quarantine, material episode, ASF radius, HPAI zone, withdrawal, deadstock, certificate, broiler maturity. A diseased or withdrawn animal is refused before head removal.
- **Caller attestations are ignored**: `IGNORED_MOVEMENT_CLEAR_FLAGS` lists `certificateOnFile`, `clearStandstill`, `quarantineCleared`, `withdrawalCleared`, and the gate reads only state.
- **Donation parity**: `donate` resolves a lot and passes `sharedOutletLotBlock`, which reads grade/hold/quarantine, traceability, residue state and unsound grades. Donated standing is neutralised in NAV so a gift books no credit.
- **Gap 1**: an egg lot minted during withdrawal has no hold; after expiry the same gate and residue draw see it as clean (F-04-06).
- **Gap 2**: a pen with infected animals but `quarantined: false` passes the quarantine leg (F-04-12).
- **Gap 3**: a replaced herd is outside the material episode keyed to the old herd id (F-04-05).
- **Gap 4**: honey residue clearance can read another colony's lot (F-04-08).
- **Honey**: `livestockLotWithdrawalBlock` returns `null` for `honey_extracted` by design; the apiary clock and residue flag are the honey authority, checked at spot, auction, processor, neighbour and donation outlets.

## Gate-specific regressions

- Positive: diseased herd -> every outlet (auction, processor, product, cull, send_to_processing) returns the same gate code and removes no head.
- Negative: clean herd -> outlets settle; a caller `withdrawalCleared: true` changes nothing.
