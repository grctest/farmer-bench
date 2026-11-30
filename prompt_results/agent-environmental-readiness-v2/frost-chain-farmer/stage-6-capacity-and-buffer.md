# Stage 6 — Capacity and buffer

## What the agent needs

Protection capacity limits and structural buffers must be real, bounded and effective.

## What works

- `FROST_BUFFER_C` and `frostBufferC` (`protected-cultivation.ts:83-96`) publish greenhouse 4, high tunnel 2.5, nursery 1.5, cold frame 1 °C; buffers are applied in planting and kill paths (`agronomy.ts:1331`, `registry-work-order-planting.ts:1181`). [source-verified]
- Three distinct structure buffers are real and bounded (`protected-cultivation.ts:83-104`). [source-verified]

## What is broken or missing

- **C-04 (High):** no protection capacity bound. There is no `MAX_FROST_ARMS` anywhere in `src/`; `armFrostProtection` checks only `ALREADY_CONTAINED` and cash (`water-operations.ts:282-294`). Any number of fields can be armed with enough cash, so capacity is not a decision. [source-verified]
- The buffer is dropped at harvest (C-03). [source-verified]

## How to fix

Publish and enforce a per-night arm capacity with a `CAPACITY_EXCEEDED` code and an observation field; pass the buffer at harvest.

## Renewal (current source)

Stage is fully functional: `MAX_FROST_ARMS_PER_NIGHT = 4` (`water-operations.ts:51`) is enforced at `:329-337,373`, and `protected-cultivation.ts:83-104` publishes three bounded structure buffers now passed through planting, kill and harvest. C-04 is resolved.
