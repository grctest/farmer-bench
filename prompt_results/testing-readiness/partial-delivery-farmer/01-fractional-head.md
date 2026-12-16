# Fractional head removal

Covers `lat.md/livestock-systems.md#Movement, processing, and reportables` and
`lat.md/error-model.md#Validation boundaries` (committed-artifact) against source
(source-verified).

## Boundary

`removeHeadAndValue` (`src/farmbench/engine/livestock-value.ts:140`):

- throws `RangeError` unless `requestedHead` is a non-negative safe integer;
- throws `RangeError` when the herd head itself is not a non-negative safe integer;
- returns the herd unchanged for zero head;
- clamps `headRemoved = min(requestedHead, herd.head)` and apportions tracked animal ids
  deterministically (sorted by code units), validating that requested ids are unique,
  active and match the removed head.

A fractional animal cannot be invented or destroyed: the input is rejected before any
write, and tracked individuals are removed by id only from the active set.

## Handler boundary

The livestock sale/processing handlers pass integer head counts from validated tool
arguments and persist the removed ids on the movement where a per-head table exists
(`registry-livestock-sales.ts:1465`). A typed rejection reaches the agent as a
`VALIDATION_ERROR`/`ANIMAL_NOT_FOUND` envelope rather than a harness fault.

## Observed outcome

Fractional delivery is refused; the herd, cash and ledger are untouched.
