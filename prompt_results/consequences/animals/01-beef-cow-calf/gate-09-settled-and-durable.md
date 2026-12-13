# Gate 9 - Settled and durable

**Verdict: Pass with one open settlement defect.** Every cash, book-value and fine leg I traced posts exactly once behind an idempotency guard and survives replay; the multi-carcass disposal charge still mis-prices older deaths.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=sell`; `send_to_processing`; `sell_product`; `husbandry_task dispose`; Night close |
| Registration/availability predicate | Live head, mapped product, traceable lot, due schedule row |
| Handler | `sellLivestock`, `sellLivestockProduct`, `settleDueProcessing` (`src/farmbench/engine/market-system.ts`), `advanceDisposalCompounding` |
| Engine mutation | Head/value removal, movement rows, lot quantity/value, scheduled rows, `disposalCompoundedMovementIds`, `livestockEvasionFines` |
| Scheduler/Night caller | `settleDueProcessing` on the market Night; `disposalCompoundingNight` on the finance Night (`finance/lifecycle-night.ts:51`) |
| Persisted state | Ledger entries and once-keys; `scheduled`; `disposalCompoundedMovementIds`; `marketSalePaths.residueFinePosted` |
| Observation/alert | `PROCESSOR_PICKUP_MISSED`, `DISPOSAL_COMPOUND`, sale receipts with book value and net revenue |
| Recovery action | Dispose dead stock; wait out withdrawal; re-book pickup |
| Buyer/disposal gate | Sale gate before any head/cash move; disposal pairing before the deadstock gate clears |
| Ledger/NAV settlement | Revenue: `cash`/`livestock_sales`; book value: `livestock` credit / `livestock_sales` debit (`livestock-value.ts#livestockSaleBookValueEntries`); mortality: `losses`/`livestock` (`#livestockWriteOffEntries`); receivable then cash (`market-system.ts#settleProcessingItems`); fines: `fines` + `cash`/`accounts_payable` |
| Exact source symbol | `removeHeadAndValue` (`livestock-value.ts:142`), `applyMortalityWriteDown` (`:342`), `advanceDisposalCompounding` (`livestock-husbandry.ts:1674`), `settleProcessingItems` (`market-system.ts`) |
| Evidence class | source-verified |

## Invariants checked in source

- `removeHeadAndValue` asserts `valueRemovedCents + remainingValueCents === startingValue` and forces zero value at zero head (`livestock-value.ts:203-241`); a broken split throws rather than minting value.
- Mortality book value is written down once per tick in `createLivestockSystem` and posted once as a write-off (`livestock.ts:554-570,651-661`).
- Live sale posts revenue and the reclassified book value in one balanced entry (`registry-livestock.ts:2956-2983`); the herd value was already reduced, so NAV cannot count the same animal twice.
- Product sale reduces inventory value by exactly the sold share and reclassifies the matching livestock book value (`registry-livestock-sales.ts:1310-1341,1499-1532`).
- Processing receivables settle once by deleting the scheduled row after posting cash (`market-system.ts#settleProcessingItems`).
- Evasion fines are once-keyed by movement id in the ledger and mirrored in `livestockEvasionFines` (a dropped map is healed, not re-posted) (`livestock-sale-gate.ts#postEvasionFine:345-453`).
- Residue fines are once-keyed by product/lot/year (`registry-livestock-sales.ts:831-867`).

## Open defect

- `staleDisposalClock` prices all outstanding deaths from the **newest** death ordinal (`livestock-husbandry.ts:1575-1580`) while `advanceDisposalCompounding` settles a key for every outstanding death (`:1692-1701`). An older carcass is charged at the newer carcass's much smaller lateness and is then marked settled forever. The prior audit's separate cash-truncation finding is resolved: the charge now goes through `payOrAccrue` (`:1704-1710`) so the unpaid remainder lands in `accounts_payable` instead of being forgiven.
