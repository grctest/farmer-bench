# Path 1 — fractional head

## Claim under test

Prompt §3.1: `removeHeadAndValue` must reject or round safely; no fractional animal may be invented or destroyed.

## What the code does [SV]

`src/farmbench/engine/livestock-value.ts#removeHeadAndValue` (`:129-177`):

- `Number.isSafeInteger(requestedHead) && requestedHead >= 0` is required; otherwise `RangeError('head removal must be a non-negative integer')` (`:133-135`).
- `headRemoved = Math.min(requestedHead, herd.head)` (`:142`), so an over-request cannot remove more head than exist.
- `proportional = round(startingValue * headRemoved / herd.head)`; `valueRemovedCents = headRemoved >= herd.head ? startingValue : clamp(proportional, 0, startingValue)` (`:143-148`).
- Remaining cohorts/batches are re-apportioned with deterministic largest-remainder allocation (`#apportionHead:48-75`, `#withUpdatedBatchCounts:78-121`), so no fractional cohort head survives.

## Runtime probe [RP]

See README: request `1.5` throws `RangeError`; request 3 on a 10-head herd removes exactly 3 head and 300 of 1000 cents; request 99 removes all 10 head and 1000 cents.

## Observed state changes / rejection codes / score effect

- Fractional request is a thrown `RangeError` (a harness-class boundary error unless the tool handler pre-validates). At the tool layer `registry-livestock-depth.ts:249-251` and `animal-care.ts` validate `headCount` with `Number.isSafeInteger`, so an agent sees `VALIDATION_ERROR` rather than a throw.
- No fractional head or value enters state; NAV moves only by the integer write-down.

## Bottom line

**Guarded** (source-verified + pure-function runtime probe; no session probe).
