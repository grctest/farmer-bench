# Stage 1 - fractional head

Scenario: an agent requests a fractional head or quantity delivery and expects a
fractional animal to be invented or destroyed.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/livestock-systems.md#Movement, processing, and reportables`
- `lat.md/error-model.md#Validation boundaries`

## Source chain

`removeHeadAndValue` (`src/farmbench/engine/livestock-value.ts:142`):

- `if (!Number.isSafeInteger(requestedHead) || requestedHead < 0) throw new
  RangeError('head removal must be a non-negative integer')` (lines 147-149).
- Invalid herd head is also rejected (lines 150-152).
- `requestedHead === 0` is a no-op (lines 153-159).
- `headRemoved = Math.min(requestedHead, herd.head)` (line 161) - never more
  than the herd holds.
- Tracked-id removals require unique ids that exactly match removed head
  (lines 171-186), so a caller cannot name half an animal or duplicate ids.
- Weaned-head removal is validated against available head (lines 214-229).

The dispatcher catches the thrown `RangeError` and returns a structured
rejection without applying any candidate state
(`src/farmbench/runner/dispatcher.ts:1475-1493`).

## Observed outcome (from source)

- `requestedHead: 1.5` -> `RangeError` -> rejection envelope, no state change.
- `requestedHead: 1e9` -> capped at `herd.head`.
- `requestedHead: 0` -> OK no-op.

## Classification

**Held.**
