# Edge 1: zero-acre harvest

Objective 1 - a zero-area harvest must not mint a negative or non-finite lot
value.

## Intended behaviour

`lat.md/invariants.md`: fail-fast structural checks; physical quantities are integers and
non-negative. `lat.md/core-primitives.md#Money and rounding`: money is integer
cents; quantities are validated before they enter state.

## Source evidence

- Field acres are checked as finite and non-negative, fractional allowed:
  `src/farmbench/engine/state/invariants.ts:1453-1456` and the fractional label
  set `1515-1529`, with the invalid-value filter `1530-1545`.
- Work-order acres must be positive: `invariants.ts:852-853`
  (`work order ${order.id} acres must be positive`).
- Harvest completion requires the order's acres to equal the field's:
  `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion:370-376`
  (`order.acres !== field.acres` -> `TypeError`).
- Harvested quantity is clamped and rounded:
  `crop-completion-harvest.ts:1309-1318` (`Math.max(0, Math.round(...))`).
- The lot mint validates its inputs:
  `src/farmbench/engine/harvest.ts#harvestToInventory:811-852`
  (`!Number.isFinite(harvestedQuantity) || < 0` -> `RangeError`; value cents
  must be a safe integer, `908-914`).
- Straw residue: `crop-completion-harvest.ts:1520-1531` computes
  `recoveredStrawKg` proportional to `field.acres`, and `:184-192` divides by
  `field.acres` only when `recoveredStrawKg > 0`.

## Assessment

A zero-acre harvest is structurally unreachable: an order on a zero-acre field
would need `order.acres === 0`, which the invariant rejects, and a mismatched
order throws in `applyHarvestCompletion`. With zero acres the lot quantity is 0
and the lot value is 0 - neither negative nor non-finite - and the safe-integer
value check at `harvest.ts:908-914` covers overflow.

One hardening gap: the division at `crop-completion-harvest.ts:191` has no
explicit zero-acres guard. It is currently safe only because
`recoveredStrawKg` is itself proportional to acres (so it is 0 when acres is 0).
Reported as **LOW-2** in [findings-and-fixes.md](findings-and-fixes.md).

Runtime not re-probed.
