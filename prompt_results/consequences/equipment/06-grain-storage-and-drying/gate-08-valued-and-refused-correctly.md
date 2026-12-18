# Gate 8 - Valued and refused correctly

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Every grain outlet: `sell_spot`, `settle_elevator`, `haul_load`, direct/market-channel and contract sales, donation/feed diversion, insurance/collateral, `sell_structure`. |
| Registration/availability predicate | Domain/phase gates; no caller grade/moisture label is trusted. |
| Handler | `markets.ts#sellSpotLot`; `logistics.ts` elevator settlement (~L1473); `market-channels.ts` (~L826); `markets-specialty.ts` (~L928). |
| Engine mutation | `drying.ts#effectiveGradeForLot` (persisted refusal, crop refusal, bruise/chilling, mycotoxin >= 50 -> `sample`, co-storage uplift) -> `market-sale-paths.ts#settledLotPriceCents` (DON/germination/bruise/severe-moisture grade caps, crop refusal, docks) -> `elevator.ts#assertLotSaleable` (severe moisture/ornamental). `sellSpotLot` forces a sample-grade lot to the authoritative quote and ignores a caller price unless state-derived. |
| Scheduler/Night caller | Night regrades lots via `grainGradeAfterAging` + `settlementGradeAfterStorage` (bin mixing). |
| Persisted state | Grade, moisture, DON, bruise, germination, splits, foreign material, heat damage, refusal reason, pest contamination, co-stored mate indexes. |
| Observation/alert | `get_storage_status`, sale quote tools, elevator matrix. |
| Recovery action | Dry, aerate, bait, re-grade only through real quality. |
| Buyer/disposal gate | The gates above; `storagePestBuyerGate` only on haul. |
| Ledger/NAV settlement | One ticket per sale: `crop_sales` credit, `cash`/`receivables` debit; structure sale posts `cash`/`structures`/`other_income` or `losses` through `auctionSettlement`. |
| Exact source symbol | `src/farmbench/engine/elevator.ts#assertLotSaleable`; `src/farmbench/engine/markets.ts#spotQuoteForLot`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`. |
| Evidence class | source-verified |

**Verdict: PARTIAL.** Every outlet consumes the same persisted grade, moisture, DON, heat and co-storage truth, and caller labels are ignored. One persisted contamination truth is not consumed: `pestContaminated` is refused only on haul completion (`crop-haul.ts` L538), so `sell_spot`/`settle_elevator`/direct/contract outlets can settle a contaminated lot at full grade and the received elevator lot does not carry the flag (F-06-02). `binMixingDockageCents` is helper-only, but mixing is priced through the persisted Night grade downgrade.
