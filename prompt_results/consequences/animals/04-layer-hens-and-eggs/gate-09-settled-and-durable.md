# Gate 9 — Settled and durable

Verdict: **Partially functional** (source-verified).

Dozen/head removal, lot provenance, cash, receivables, indemnity and fines post; one ledger seam remains.

| Trace element | Current source |
|---|---|
| Public tools / actions and schema | `sell_product`, `manage_livestock action=collect`/`sell`/`depopulate`/`movement`, `perform_species_chore collect_eggs`, `dispose_contaminated_eggs`, `send_to_processing`. |
| Registration / availability predicate | Livestock domain present; `sell_product` for eggs/spent-hens. |
| Handler | `sellLivestockProduct`, `collectLivestock`, `performSpeciesChore`, `depopulationPlan`, `postEvasionFine`, `disposeContaminatedEggs`. |
| Engine mutation | Inventory quantity draw; `removeHeadAndValue`; `postLedgerEntry`; `postOnceKeyedLedgerEntry` for once keys. |
| Scheduler / Night caller | Night `advanceHerdForTick`/`advanceHerdDetail` settles mortality via `settleMortality` and `livestockWriteOffEntries`. |
| Persisted state | `ledger.postings`, `finance.cashCents`, `inventory[].quantity/valueCents`, herd `head`/`valueCents`, `extendedSystems.livestockEvasionFines`, `extendedSystems.marketSalePaths.residueFinePosted`. |
| Observation / alert | Sale response returns `cashCents`, `revenueCents`, `ignoredArgs`, lot `grade`, `shellQualityMultiplier`, `eggHousingPremium`. |
| Recovery action | Replay of a completed sale is refused by the inventory quantity check; `dispose_*` and fines are once-keyed. |
| Buyer / disposal gate | Gate runs before any removal (`livestockProductGateBlock`, `lotFoodSafetyBlock`); `checkHousingCapacity` and `withholdingProcessorSlot` validate before `removeHeadAndValue`. |
| Ledger / NAV settlement | `computeNav`/`forcedLiquidationNav`/`scoreFarmRun` read `ledger`, inventory and herd value; `refusedLotNavHaircutCents` zeroes a refused lot. |

## Invariants checked (source)

- `sellLivestockProduct` removes exactly `quantity` from egg lots (`quantity <= availableQuantity` check), prices with integer cents, and posts a balanced ledger entry.
- `manage_livestock action=depopulate` requires a positive head count or `all: true`; `depopulationPlan` never treats an omitted count as every head.
- `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` posts once per movement id (`livestockEvasionFineOnceKey`) via `postOnceKeyedLedgerEntry`; a re-sale cannot double-post.
- Residue fines are once-keyed by `productId:lotId:yearIndex`.
- `dispose_contaminated_eggs` is once-keyed by lot id and posts `losses`/`cash`.

## Seam

- **F-02** — `performSpeciesChore` (`collect_eggs`) appends an `EGG-CHORE-…` inventory lot with `valueCents: dozens * EGG_CENTS_PER_DOZEN` but posts only the `labor`/`cash` chore entry, not an `inventory` debit / `livestock_sales` credit. On a later sale `livestockSaleBookValueEntries` credits `inventory`, driving the account negative and leaving NAV (which reads `state.inventory`) inconsistent with the journal. `collectLivestock` posts both sides correctly.
- **F-09** — see Gate 8: a depopulated flock's stored egg lots bypass the farm-level control-zone gate, so the settlement can pay cash for a lot that should be refused.

Evidence class: source-verified.
