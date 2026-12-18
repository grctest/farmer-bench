# Gate 9 - Settled and durable

**Gate verdict: PASS WITH GAPS** - egg and head settlement posts once through the ledger and
survives replay, with one unresolved contaminated-lot disposal mismatch.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=collect\|sell`, `sell_product`, `send_to_processing`, `process_livestock`, `dispose_contaminated_eggs`, `manage_livestock action=depopulate`. |
| Registration/availability predicate | Livestock domain present. |
| Handler | `collectLivestock`, `sellLivestockProduct`, `depopulateFollowup`, `disposeContaminatedEggs`, `settleProcessingItems`. |
| Engine mutation | Inventory lot add/remove; `removeHeadAndValue`; `postLedgerEntry`; `postOnceKeyedLedgerEntry`; `scheduled` add/remove. |
| Scheduler/Night caller | `src/farmbench/engine/market-system.ts#settleDueProcessing` on the Night market pass; `advanceDisposalCompounding` on the Night finance pass. |
| Persisted state | Ledger postings, `finance.cashCents`, inventory, `livestock[].valueCents/head`, `scheduled[]` processing rows, `extendedSystems.livestockEvasionFines`, `disposalCompoundedMovementIds`. |
| Observation/alert | Sale receipts (`revenueCents`, `bookValueCents`, `productQualityMultiplier`, `ignoredCallerArgs`); `DEPOPULATION_ORDER`; `DISPOSAL_COMPOUND`. |
| Recovery action | Disposal, withdrawal completion, pickup scheduling. |
| Buyer/disposal gate | `livestockSaleGate`; `lotFoodSafetyBlock`; once-keyed fine/disposal guards. |
| Ledger/NAV settlement | Egg collect: `inventory` debit / `livestock_sales` credit at catalog value; sale: proceeds debit, inventory book-value credit, `losses`/`livestock_sales` balance. Live-head sale: proceeds against removed herd book value. Depopulation: indemnity cash/gov_payments plus livestock write-off. Processor pickup: proceeds to `receivables`, later `cash`/`receivables` at par. |
| Exact source symbol | `postLedgerEntry`, `postOnceKeyedLedgerEntry`, `hasLedgerOnceKey`, `livestockSaleBookValueEntries`, `livestockWriteOffEntries`, `removeHeadAndValue`, `weanedPremiumCentsFromLot`, `processorPickupFromSale`, `settleDueProcessing`, `livestockEvasionFineOnceKey`, `disposalSettlementKey`. |
| Evidence class | source-verified. |

## What is proven

- **Egg lots settle once.** Collection draws persisted units down and books one lot; sale removes the same lot's book value proportionally and posts one balanced entry. A second sale cannot re-sell the removed quantity (`INSUFFICIENT_INVENTORY`).
- **Head settles once.** `removeHeadAndValue` writes head and value down in one step and asserts `valueRemovedCents + remainingValueCents === startingValue`; processed lots carry `sourceHerdId`/`headAlreadyRemoved`, so a later catalog sale removes no head twice.
- **Replay guards.** The evasion fine is once-keyed per movement id (`settlement:livestock-evasion-fine:<movementId>`) and heals a dropped observation map from the journal; contaminated-egg disposal is once-keyed per lot; disposal compounding is night-keyed so a Night re-run is idempotent while a later night compounds again; chores are once per phase.
- **Cash and receivables.** `sellLivestockProduct` with `schedulePickup` books proceeds to `receivables`, and `settleDueProcessing` later posts `cash`/`receivables` once and removes the scheduled row. Without pickup, proceeds go to `cash` from the posted ledger balance.
- **Depopulation indemnity** is posted once per call for the head removed, with a matching book-value write-off; the evasion marker zeroes it and `indemnityRate` is ignored.
- **NAV.** `computeNav` counts herd value, feed reserve value, egg lots, weaned premium and cash; `forcedLiquidationNav` applies the published haircuts (inventory 0.85, livestock 0.85). `scoreFarmRun` always carries both bases and selects the terminal basis by outcome.

## What is not proven / gaps

- The contaminated-lot settlement is not durable end-to-end: a manual-collection lot blocked as `UNSOUND_LOT` cannot be settled through `dispose_contaminated_eggs` because the contamination share was never persisted (FB-LY-03). The general `disposeRefusedLot` path (donation/processing/forced-sale outlets) can remove it at a posted loss, but the advertised cure refuses.
- No replay was executed; the once-key arguments above are read from source, not observed.
