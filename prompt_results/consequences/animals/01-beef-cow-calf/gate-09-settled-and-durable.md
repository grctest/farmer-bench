# Gate 9 — Settled and durable

## Verdict

**Partially functional.** Head removal, movement provenance, inventory lots, cash, receivables, disposal compounding, and NAV write-downs are posted through bounded ledger helpers and the sale path is once-only under replay. Disposal-clear durability can be lost after 20 care records (F-02), and per-animal withdrawal is one day late (F-08).

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `buy_livestock`, `manage_livestock` `sell`, `treat`, `call_vet`, `dispose`, `clean_incident`, `remove_manure`, `process_livestock`, `sell_product`, `send_to_processing`, and `get_livestock_movements`. |
| Registration / availability | All live-settlement actions require a live herd; `sell`/`process` require the shared gate and sufficient head; `sell_product` requires matching inventory and lot provenance. |
| Handler | `removeHeadAndValue`, `livestockSaleBookValueEntries`, `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `settleHerdBookValue`, `appendHerdMovement`, `advanceDisposalCompounding`, and `computeNav`/`forcedLiquidationNav`. |
| Engine mutation | Sale removes live head, appends a `sale` movement with premises/counterparty/animal ids, writes inventory/grade/origin on processing, records transport mortality as a death movement, and calls `recordCareTask` for disposal when transport mortality occurs. Disposal compounding writes a ledger fine, neighbour complaint, possible enteric disease, and a bounded high-water/settlement-key set. |
| Scheduler / Night caller | `advanceDisposalCompounding` is called by the Night finance close; the key is `${disposalSettlementKey(herd.id, movement.id)}@${clockOrdinal}` plus a per-herd high-water key, so a Night re-run does not post twice. `settleHerdBookValue` runs after every livestock tick. |
| Persisted state | `movements` (purchase, birth, death, sale), `valueCents`, `inventory` lots with product/origin/grade/processingQuality, `ledger` entries with once keys, `finance.cashCents`, `extendedSystems.disposalCompoundedMovementIds`, and `notices` `DISPOSAL_COMPOUND`. |
| Observation / alert | `disposalCompoundingPreview` reports the due charge/pathogen pressure without posting; `get_herd_status`/`get_herd_health_status`/`buildObservation` consume the resulting cash/head/NAV. |
| Recovery action | The only lawful disposal recovery is the paid `dispose` care task; it writes a care record that `staleDisposalClock` pairs with a death ordinal. The missing durable pointer is F-02. |
| Buyer / disposal gate | `livestockSaleGate` refuses deadstock (`DEADSTOCK_NOT_SALEABLE`), quarantine, withdrawal, and clinical states before cash/head removal; `sell_product` uses `lotFoodSafetyBlock`; processing uses `processorDeliveryAcceptance` and a slot ledger. |
| Ledger / NAV settlement | `postLedgerEntry` settles cash/accounts; `livestockSaleBookValueEntries` separates proceeds, commission, shrink, and write-off; `settleHerdBookValue` prevents the tick from overstating NAV; `computeNav` and `forcedLiquidationNav` are read-only projections. |
| Exact source symbols | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue`, `#applyMortalityWriteDown`, `#livestockSaleBookValueEntries`; `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundingPreview`, `#advanceDisposalCompounding`, `#disposalSettlementKey`; `src/farmbench/engine/finance/lifecycle-night.ts` (Night caller); `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`; `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`. |
| Evidence class | `source-verified`; no runtime probe. |

## Settlement invariants

- The sale path removes `head` and its proportional book value through `removeHeadAndValue`; a second call cannot sell already-removed head because the persisted `head` is reduced.
- Disposal compounding has one charge per death-movement/night and a high-water key. The care-ring eviction in F-02 can resurrect a **previously disposed** death, however, because the only record that the death was disposed is a care task that can be dropped after 20 subsequent care actions.
- `disposalCompoundingPreview` is read-only and uses the same `staleDisposalClock` as the writer, so a preview and Night writer agree before the care ring evicts the history.
- `settleHerdBookValue` uses `Math.min(advanced.valueCents, herdValueAfterMortality(...).valueCents)`, preventing an upward overwrite after a loss.
- `cleanIncidentLivestock` posts under a per-herd/kind/phase once key, and `remediatePenLivestock` under `pen-remediation:<herd>:<year>:<day>:<phase>`; a replay of the same phase returns `PRECONDITION_FAILED` without a second ledger entry.
- No runtime replay was performed; the source assertions above are the full verification basis.
