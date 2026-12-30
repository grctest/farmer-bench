# Stage 3 — Book value

`resaleValueCents`: is it a live state field that the sale debits, or a display-only number?

## Code path

- `machine.resaleValueCents` is the stored NAV mark. `collectRawSums`
  (`src/farmbench/engine/scoring.ts:862`) sums it into the scored `machinery`
  bucket; `withRecomputedResale` (`src/farmbench/engine/machinery.ts:550`)
  rewrites it on condition changes. It is **not** what the sale debits.
- The sale debits `machineBookValueCents(machine, equipmentBalance)`
  (`src/farmbench/engine/machinery.ts:1996`): `basis = purchaseCostCents ??
  fullConditionValueCents(machine)`, then `min(basis, equipmentLedgerBalance)`.
- `sell_machine` (`src/farmbench/tools/registry/machinery.ts:1650-1672`) credits
  `equipment` by that book value and posts the rest to `other_income` (gain) or
  `equipment_disposal_loss` (loss).
- `sellMachine` (`src/farmbench/engine/equipment-acquisition.ts:132`) removes the
  machine and detaches any attachment/header references; it does not touch the
  ledger when `cashAlreadyPosted: true` (the dispatcher posts the ledger first).

## Probe (`--seed 1`, fixed) — the book-value defect

| Machine | `get_machinery_status.bookValueCents` | settlement `bookValueCents` | Result |
|---|---|---|---|
| `combine_class7` (opening) | 9,166,667 | 0 | gain 785,250 booked, no equipment credit |
| `planter_8row` (opening) | 1,538,462 | 0 | gain 712,500 booked, no equipment credit |
| bought `M-1` (subsoiler, 472,500c) | 472,500 | 472,500 | correct |

Opening-fleet equipment ledger balance is 0 (`opening.equipmentLedgerCents: 0`),
so the cap in `machineBookValueCents` flattens every opening machine's book
value to 0. The unit test
`tests/unit/engine/p0-machinery-integrity.test.ts` "opening machine disposal has
a nonzero book basis and an equipment credit" **fails**: expected
`fullConditionValueCents` (2,769,231 on its seed), received 0 (run 2026-12-29:
6 pass / 2 fail).

## Probe (`--seed 1`, fixed) — cross-asset ledger poisoning

1. `buy_machine subsoiler` → equipment ledger = 900,000.
2. `sell_machine combine_class7` (opening) → `bookValueCents: 900,000`,
   `lossCents: 114,750`, equipment ledger = 0.
3. `sell_machine M-1` (the machine that was actually bought) →
   `bookValueCents: 0`, `gainCents: 639,750`.

The cap lets an opening machine consume **another asset's** equipment basis, so
P&L attributes a loss to the wrong asset and a gain to the wrong asset.

## Verdict

**Broken.** The state field `resaleValueCents` is live in NAV but is not the
sale's carrying value, and the settled book value is 0 for the whole opening
fleet while observation advertises the full-condition basis. Evidence:
`runtime-probed` (seed 1) + `source-verified` + failing unit test. See F-01,
F-02, F-03.

