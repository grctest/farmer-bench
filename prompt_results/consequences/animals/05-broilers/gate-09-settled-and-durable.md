# Gate 9 - Settled and durable

Prompt `05-broilers` | Run identity as `README.md`. Evidence: **source-verified**; no runtime probe.

| Trace field | Record |
|---|---|
| Public tool/action and schema | `send_to_processing`; `process_livestock`; `sell_product`; `manage_predation dispose`; `manage_animal_care husbandry_task=dispose`; `manage_livestock action=depopulate` |
| Registration/availability predicate | `M/A/E`; depopulation needs a reportable standstill |
| Handler | `registry/markets.ts`; `registry/animal-care.ts`; `registry/predation.ts`; `registry-livestock-followups.ts#depopulateFollowup` |
| Engine mutation | `removeHeadAndValue`; `liveStockSaleBookValueEntries`; `postLedgerEntry`/`postOnceKeyedLedgerEntry`; `processorPickupOutcome`; `settleDueProcessing`; `depopulationPlan` |
| Scheduler/Night caller | Livestock system (pickup outcome) runs before market-system (receivable settlement) in `systems.ts`; disposal compounding in finance Night |
| Persisted state | Ledger entries, `receivables`, `cash`, scheduled rows, `disposalCompoundedMovementIds`, `livestockEvasionFines`, inventory lots, herd value/head |
| Observation/alert | `PROCESSOR_PICKUP_MISSED`; `DEPOPULATION_ORDER`; `DISPOSAL_COMPOUND`; processor receipt fields |
| Recovery action | Rebook another day; dispose carcasses; cure withdrawal |
| Buyer/disposal gate | Sale gate before any head/cash removal |
| Ledger/NAV settlement | Balanced postings only; `livestockSaleBookValueEntries` refuses a repeated account and enforces debits == credits; NAV reads herd/inventory/cash/receivables |
| Exact source symbol | `src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries` (invariant checks 377-444); `src/farmbench/engine/market-system.ts#settleProcessingItems`; `src/farmbench/engine/livestock.ts` (pickup rows 685-745); `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` |
| Evidence class | source-verified |

Once-only evidence:

- Processor receivable rows are removed from `scheduled` on settlement (`settleProcessingItems` filters by id), and the same row cannot settle twice because the second pass finds no row.
- A pickup miss reschedules the row `+3` days and cuts its amount before settlement, because the livestock system runs before the market system in `systems.ts`.
- The disposal charge is guarded by a night-scoped settlement key (`DISP-<herd>-<movement>@<ordinal>`), so a Night re-run is idempotent.
- The evasion fine is once-keyed (`settlement:livestock-evasion-fine:<movementId>`) with a persisted observation map.
- `process_livestock` stamps `headAlreadyRemoved` on the lot, so a later product sale cannot remove the same head twice.

Residual risks: `process_livestock` discards the posted evasion fine (BR-04); the 512-key disposal set can roll off keys for very large death counts and re-charge on a Night re-run (BR-15); the incubator cost is not capitalized, leaving a standing `livestock` account balance with no herd asset behind it (BR-07).

Result: **PASS with caveats**.
