# Stage 6: Sale

`sell_fish` is the sole fish outlet.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `sell_fish`. |
| Schema | `quantityLb` only; no `lotId` is read. |
| Registration/availability | `crop-animal-expansion.ts:662`, phase `M/A/E`. |
| Handler | `sellFish` (`animal-enterprises.ts:1574`). |
| Engine mutation | inventory lots reduced/removed; cash credited. |
| Scheduler/Night caller | none. |
| Persisted state/invariants | inventory; ledger. |
| Observation/alert | dead-lot refusal, outlet refusal notices. |
| Ledger/NAV | `postLedgerEntry` cash debit / livestock_sales credit (`1649-1656`). |
| Source symbol | `src/farmbench/engine/animal-enterprises.ts#sellFish` (1574). |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: integer pounds; the caller lot id is explicitly ignored (`crop-animal-expansion.ts:670-673`).
2. Registration: single outlet; no catalog fish buyer lane.
3. Availability: phase-based.
4. Handler: lien guard over all fish lots; then quantity validation.
5. Engine mutation: FIFO lot consumption.
6. Night: none.
7. Invariants: quantity and value maintained.
8. Observation: `DEAD_FISH_NOT_SALEABLE`, `INSUFFICIENT_INVENTORY`, per-lot block codes.
9. Ledger: exactly one posting.
10. Evidence: source-verified.

One Medium friction and one latent Low guard:
- Sale cannot target a lot. Lots are consumed in array order, so an agent cannot choose which grade to sell.
- If **any** fish lot is dead or zero-quantity, the whole sale is refused (`1586-1599`), even when the requested pounds could come from healthy lots. Enhanced: latent Low - no current producer creates such a lot (harvest grades A/B/C at `1356-1366`; `sellFish` removes consumed lots at `1640`); reachable only from persisted/legacy state.
- New Medium (enhancement pass): a C-grade lot is refused with `UNSOUND_LOT` and `manage_fish_pond`, which cannot change an already-harvested lot (`1566-1570`, `1477-1479`); early harvest can create it (`1356-1366`). See NEW-01.

The prompt's F14-04 claim that value is not bound to the persisted lot is **not reproduced**: `perLb = lot.valueCents / lot.quantity` (`1615-1618`) and `settledLotPriceCents` prices from the persisted lot.

## Verdict

Partially functional: cash/inventory settle once and value is lot-derived, but lot selection and the over-broad dead-lot guard materially constrain an agent.
