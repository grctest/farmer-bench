# Stage 6 — Gain/loss posting

Trace the cash delta and any gain/loss entry; is the difference between book and resale booked?

## Code path

The `sell_machine` handler builds one balanced posting
(`src/farmbench/tools/registry/machinery.ts:1657-1686`):

- debit `cash` `proceedsCents`
- credit `equipment` `bookValue`
- credit `other_income` `gainCents` if proceeds > book
- debit `equipment_disposal_loss` `lossCents` if book > proceeds

then posts through `applyEffects` and removes the asset via `sellMachine`.
Gain/loss is exactly `proceeds - bookValue`; the ledger stays balanced
(`assertLedgerBalanced` passes in the unit suite).

## Probe (`--seed 1`, fixed)

| Sale | proceeds | book | gain | loss |
|---|---|---|---|---|
| `combine_class7` (opening) | 785,250 | 0 | 785,250 | 0 |
| `planter_8row` (opening) | 712,500 | 0 | 712,500 | 0 |
| bought subsoiler `M-1` (new, 900,000c) | 639,750 | 900,000 | 0 | 260,250 |
| bought used subsoiler (472,500c, repaired +20) | 240,352 | 472,500 | 0 | 232,148 |

- On bought kit the posting is coherent: cash matches proceeds, equipment is
  credited by the purchase cost, and the loss reflects fees + depreciation.
- On the opening fleet the posting is **wrong**: `book = 0`, so the full
  proceeds are booked as `other_income` gain and the `equipment` account is
  never credited. The opening fleet was never capitalised (equipment ledger
  balance 0), which the cap in `machineBookValueCents` converts into a zero book
  value.
- Cross-asset poisoning (seed 1): after buying the 900,000c subsoiler and then
  selling the opening `combine_class7`, the sale reported
  `bookValueCents: 900,000`, `lossCents: 114,750` and zeroed the equipment
  ledger; the actually-purchased subsoiler then sold with `bookValueCents: 0`
  and `gainCents: 639,750`.

## Live caller chain

`invokeTool('sell_machine')` → `machineryToolEntries` handler
(`registry/machinery.ts:1650`) → `applyEffects` ledger post →
`equipment-acquisition.ts#sellMachine`. The gain/loss entries are real ledger
accounts (visible in `get_finance`), not response-only numbers.

## Verdict

**Partly broken.** The gain/loss mechanism exists and is posted, but the book
basis it compares against is 0 for the opening fleet and can be consumed from
another machine's equipment balance. Evidence: `runtime-probed` (seed 1) +
`source-verified` + failing unit test. See F-01, F-02.

