# Stage 4 — Re-buy pivot

Re-buy livestock and machines so array lengths are reused and new ids are
minted.

## Evidence matrix

| Entity | Allocator | Recycles after shrink? | Evidence |
| --- | --- | --- | --- |
| herd | `nextSequenceNumber('herd', state.livestock)` | No | `registry-livestock-sales.ts:2055` |
| machine | `nextSequenceNumber(...)` | No | `tools/registry/machinery.ts:291` |
| apiary colony | `allocateColonyId` + persisted high-water | No | `apiary-gates.ts:43-70`; `invariants-livestock.ts:407-417` |
| work order | high-water sequence | No | `work-orders.ts:57-65`; `invariants.ts:1302-1308` |
| value-added batch | `nextSequenceAfter` | No | `value-added-processing.ts:780` |
| transplant batch | `nextSequenceAfter` | No | `transplants.ts:297` |
| housing | `nextSequenceAfter` | No | `tools/registry/housing.ts:180,1062` |
| security alarm | `nextSequenceAfter` | No | `farm-security.ts:341` |

## Per-stage trace

- **Tool/schema:** livestock purchase, `buy_machine`.
- **Registration/availability:** dealer/livestock tools.
- **Handler:** mints id.
- **Engine mutation:** collection grows.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** hub re-checks uniqueness.
- **Observation/alert:** new entity appears in observation.
- **Ledger/NAV:** purchase posting.
- **Source symbol:** `registry-livestock-sales.ts:2055`;
  `tools/registry/machinery.ts:291`.
- **Evidence class:** source-verified.

## What works

The highest-risk pivots (herd, machine, apiary colony, work order) use
high-water allocation, so `array.length + 1` recycling is fixed for them.

## What is broken or missing

Extended collections still mint from `array.length + 1` (F-ID-01):
`value-added-processing.ts:561`, `postharvest.ts:374`, `soil-amendments.ts:309,464`,
`intercropping.ts:368`, `advanced-reproduction.ts:188`,
`diversified-enterprises.ts:544,646`, `farm-plan.ts:130`, `crop-plan.ts:348`,
`imagery.ts:200`, `input-market.ts:850`.

## How to fix

See F-ID-01.
