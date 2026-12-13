# Gate 9 - Settled and durable

**Verdict: Pass with one open shared defect.** Milk lots, dump losses, treatment and service costs, receivables and replacement purchases post once behind ledger keys or lot book values; the multi-death disposal charge remains mispriced.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `collect`, `sell_product`, `send_to_processing`, `manage_dairy`, `husbandry_task dispose` |
| Registration/availability predicate | Milkable herd, traceable lot, due schedule row |
| Handler | `collectLivestock`, `sellLivestockProduct`, `manage_dairy`, `settleProcessingItems`, `advanceDisposalCompounding` |
| Engine mutation | Lot quantity/value, herd product units, head/value removal, ledger |
| Scheduler/Night caller | Market Night settlement; finance Night disposal |
| Persisted state | Ledger once-keys, milk lots, `scheduled`, `disposalCompoundedMovementIds`, CIP once-keys |
| Observation/alert | Sale receipts, dump notices, `DISPOSAL_COMPOUND` |
| Recovery action | Dispose, re-book pickup |
| Buyer/disposal gate | Gate before cash/quantity moves |
| Ledger/NAV settlement | Collect: `inventory` debit / `livestock_sales` credit; sale: `cash` debit + `inventory` credit + `livestock_sales` margin; dump: `losses`/`livestock_sales`; treatment/service: expense/cash; receivable then cash |
| Exact source symbol | `milkCollectValueCents` (`dairy-operations.ts:1280`), `milkSettlementValueCents` (`:1294`), `dumpedMilkLossCents` (`:1394`), `removeHeadAndValue` (`livestock-value.ts:142`) |
| Evidence class | source-verified |

## Invariants

- Collection books a ledger-neutral lot at catalog value; the component/SCC multiplier is applied once at sale (`registry-livestock.ts:1775-1805`, `dairy-operations.ts:1279-1301`). A lot sold through several draws blends each consumed lot's persisted multiplier exactly once (`blendMilkSettlementMultiplier`).
- Full tank dump zeroes herd product units and posts the foregone value to `losses` (`livestock-tick.ts:632-659`).
- `manage_dairy treat_mastitis` and CIP use ledger once-keys per herd/year/day/phase, so a repeat in the same phase charges nothing (`animal-care.ts:2098-2110,2200-2240`).
- Milk processing receivables settle once and the row is deleted (`market-system.ts#settleProcessingItems`).
- Replacement purchase prices a lactating cow from persisted state and charges the premium once (`registry-livestock.ts:3437-3555`, `dairy-operations.ts#dairyReplacementValuation`).

## Open defect

- Shared disposal: `staleDisposalClock` prices all outstanding deaths from the newest death (`livestock-husbandry.ts:1575-1580`) while all keys settle (`:1692-1701`). The cash-truncation leg is fixed (`payOrAccrue`, `:1704-1710`).
