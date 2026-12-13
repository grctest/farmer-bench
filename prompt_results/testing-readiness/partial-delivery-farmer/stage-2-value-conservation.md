# Stage 2 - value conservation

Scenario: split a delivery so that removed value plus remaining value no longer
equals the starting value.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/finance.md#Ledger` - balanced postings and single-writer settlement.
- `lat.md/scoring.md#Settlement trust boundaries` - `removeHeadAndValue` is the
  single proportional head/value write-down.

## Source chain

`removeHeadAndValue` (`src/farmbench/engine/livestock-value.ts:142`):

- `startingValue = Math.max(0, herd.valueCents)`; `proportional =
  Math.round(startingValue * headRemoved / herd.head)` (lines 203-204).
- Removing the whole herd takes the whole value (lines 205-208).
- `remainingValueCents = remainingHead === 0 ? 0 : startingValue -
  valueRemovedCents` (lines 231-232).
- The function throws `RangeError('herd value write-down invariant failed')`
  unless the parts are safe integers, non-negative and sum exactly to the
  starting value (lines 233-241).
- Cohort/poultry re-apportionment is deterministic largest-remainder via
  `apportionHead` (documented in `lat.md/scoring.md#Settlement trust boundaries`).

Sale callers use `valueRemovedCents` for the livestock book-value entries
(`livestockSaleBookValueEntries`, lines 349-365) and for write-offs
(`livestockWriteOffEntries`, lines 367-379), so the ledger books exactly the
value removed from the herd.

## Observed outcome (from source)

- Any rounding path that would not conserve value throws instead of persisting.
- A full removal books all starting value and leaves zero.
- A zero-value herd removes zero and leaves zero.

## Classification

**Held.**
