# Stage 6 — Capacity and buffer

**Verdict: Half functional.**

## Design intent

`lat.md/land-water.md` expects protection capacity limits and a structural buffer to be real and bounded.

## Traced caller chain

`frostBufferC` (`protected-cultivation.ts:92`); `armFrostProtection` (`water-operations.ts:282-294`).

## What works (evidence)

- [source-verified] Three structure buffers are real and bounded (`protected-cultivation.ts:83-96`).

## What is broken or missing for an AI agent (evidence)

- [source-verified] No `MAX_FROST_ARMS` in `src/**`; arming checks only `ALREADY_CONTAINED` and cash (`water-operations.ts:282-294`).

## How to fix

- Publish and enforce a per-night arm capacity with a `CAPACITY_EXCEEDED` code and observation field.
