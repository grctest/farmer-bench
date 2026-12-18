# Stage 6 — Gain/loss posting: is the difference between book and resale booked?

## Design intent

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending` and `lat.md/finance.md#Ledger` define the double-entry contract: every money movement is a balanced posting, and a disposal should recognize the difference between carrying value and proceeds. `lat.md/machinery-labor.md#Acquisition and auctions` says `sellMachine` "moves ownership", while `auctionSettlement` is the priced auction authority.

## What the code does

`sell_machine` (`src/farmbench/tools/registry/machinery.ts` 1522–1582):

```
book   = machineBookValueCents(machine, equipmentLedgerBalance)
gain   = max(0, proceeds - book)
loss   = max(0, book - proceeds)
entries:
  cash                    debit  proceeds      (if > 0)
  equipment               credit book          (if > 0)
  other_income            credit gain          (if > 0)
  equipment_disposal_loss debit  loss           (if > 0)
```

`other_income` and `equipment_disposal_loss` are both real chart accounts (`src/farmbench/engine/ledger.ts` 89, 100). The entry is provably balanced: if proceeds ≥ book, debits = proceeds and credits = book + (proceeds − book); otherwise debits = proceeds + (book − proceeds) = book and credits = book. `applyEffects` then runs the invariant gate.

The engine helper `sellMachine` (`src/farmbench/engine/equipment-acquisition.ts` 78–99) posts **no** gain/loss; it removes the machine and credits cash unless `cashAlreadyPosted`. It is not exported from the public barrels, and its only production caller is this handler (machinery.ts:1580), so the handler is the whole posting authority today.

## Probe evidence (seed 1)

| Sale | proceeds | book | gain | loss | NAV delta |
| --- | --- | --- | --- | --- | --- |
| `combine_class7` | 785,250 | 9,166,667 | 0 | 8,381,417 | −39,750 |
| `planter_8row` | 712,500 | 1,538,462 | 0 | 825,962 | −37,500 |
| undelivered `subsoiler` | 639,750 | 0 | 639,750 | 0 | −260,250 (cash) |

The `equipment` account after the two opening sales was −10,705,129¢; the next purchased machine therefore priced at book 0 and its 639,750¢ proceeds became pure `other_income` gain.

## What works

- Gain/loss is genuinely booked (not skipped), on both sides, with balanced entries and named accounts.
- The posting is atomically committed through `applyEffects`, so a retry cannot half-post.
- The sale data discloses `gainCents`/`lossCents`/`bookValueCents`, so an agent can reconcile the posting.
- For a machine bought and carried at its purchase cost, the intent is coherent: proceeds below cost become a disposal loss.

## What is broken or missing for an AI agent

1. **The loss basis is not a carrying value (High, H1).** For opening-fleet machines `machineBookValueCents` returns `fullConditionValueCents` (9,166,667¢) while NAV carries 825,000¢ and the opening ledger carries nothing. The posted loss (8,381,417¢) is 211× the NAV effect (39,750¢), and the equipment credit (9,166,667¢) exceeds the account balance (0), producing a negative asset account.
2. **The gain branch becomes a phantom-income generator after that.** Because `machineBookValueCents` caps at the fleet-wide equipment balance, a negative balance forces every later disposal to book 0 book value. The probe's undelivered machine, bought for 900,000¢ and sold for 639,750¢, posted a 639,750¢ `other_income` gain. That is the opposite of the real 260,250¢ loss, and it feeds taxable income (`src/farmbench/engine/tax.ts#stateDerivedTaxPosition` reads ledger income).
3. **The gain branch is unreachable on a normal direct sale otherwise.** Buying at dealer price and selling at 75% of condition value minus fees can never produce proceeds > purchaseCost, so on a clean ledger every direct sale is a loss. That one-sidedness is a symptom of the buy/sell price asymmetry (stage 8), not itself a bug.
4. **No invariant reconciles disposal postings to NAV.** The ledger balances and the state validates even with an 8.4M¢ loss on a 39.75K¢ NAV move.

## How to fix

- Fix the basis (stage 3): opening fleet `purchaseCostCents` = opening NAV mark and an opening equipment ledger debit, or cap the equipment credit at its balance and book the remainder against an opening-equity account.
- Never let `machineBookValueCents` return 0 merely because the fleet account is negative: use a per-machine cost lot, floored at 0 per machine, not a fleet-wide min.
- Add a probe/invariant that `|posted gain/loss| ≤ |NAV delta| + commission + transport + tolerance` for every disposal, and that `equipment` never goes negative from a sale.
- Keep the gain/loss accounts, but split "opening-basis disposal" from "in-run asset disposal" so a zero-basis asset does not masquerade as profit.
