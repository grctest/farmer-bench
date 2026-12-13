# Gate 9 - Settled and durable

**Verdict: Pass with one open defect.** Processor receivables, live sales, product sales, treatment costs and mortality write-offs post once behind persisted keys; the multi-death disposal charge still mis-prices older deaths.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `send_to_processing`, `manage_livestock action=sell`, `sell_product`, `treat`, `husbandry_task dispose`, Night close |
| Registration/availability predicate | Live head, mapped product, traceable lot, due schedule row |
| Handler | `sellLivestock`, `sellLivestockProduct`, `settleProcessingItems` (`market-system.ts`), `advanceDisposalCompounding` |
| Engine mutation | Head/value removal, lot creation/consumption, scheduled rows, slot ledger, disposal key set |
| Scheduler/Night caller | Market Night settlement; finance Night disposal |
| Persisted state | Ledger once-keys, `scheduled`, `processorSlotLedger`, `disposalCompoundedMovementIds`, `marketSalePaths.residueFinePosted` |
| Observation/alert | `PROCESSOR_PICKUP_MISSED`, `DISPOSAL_COMPOUND`, sale receipts |
| Recovery action | Dispose, re-book pickup, wait out withdrawal |
| Buyer/disposal gate | Gate before head/cash moves; disposal pairing before deadstock clears |
| Ledger/NAV settlement | Revenue `cash`/`livestock_sales`; book value `livestock`/`livestock_sales`; mortality `losses`/`livestock`; receivable `receivables` then `cash`; fines `fines` + `cash`/`accounts_payable` |
| Exact source symbol | `removeHeadAndValue` (`livestock-value.ts:142`), `settleProcessingItems` (`market-system.ts`), `advanceDisposalCompounding` (`livestock-husbandry.ts:1674`) |
| Evidence class | source-verified |

## Invariants

- Head and value move together and balance (`livestock-value.ts:203-241`).
- A processing sale books a receivable at send time and the Night collector credits `receivables` exactly once, deleting the scheduled row (`market-system.ts#settleProcessingItems`).
- A missed pickup reschedules the same row by three days and cuts `amountCents`; the row is settled once at the reduced amount (`livestock.ts:663-739`).
- Slot bookings are persisted by year/day key and cannot be overwritten by a second booking (`withProcessorSlotBooking`).
- Evasion and residue fines are once-keyed (`livestock-sale-gate.ts#postEvasionFine`, `registry-livestock-sales.ts:831-867`).
- Disposal charges now accrue unpaid amounts through `payOrAccrue` (`livestock-husbandry.ts:1704-1710`).

## Open defect

- `staleDisposalClock` prices every outstanding death from the newest death (`livestock-husbandry.ts:1575-1580`) while all keys are settled (`:1692-1701`). The older carcass can never be charged again at its true lateness.
