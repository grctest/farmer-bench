# Stage 7 - Negative test

Question: attempt to sell deadstock; confirm no cash is posted and record whether the failure is explicit or silent.

## What works

- The live-head gate blocks a herd containing dead individuals before any quote or cash: `livestockSaleGate` -> `saleGateForHerd` returns `DEADSTOCK_NOT_SALEABLE` with `blockedIds` (`src/farmbench/engine/livestock-sale-gate.ts:673-688`; `src/farmbench/engine/livestock-cohorts.ts:1761-1772`).
- `liveHeadSaleGateBlock` maps that to `DEADSTOCK_REJECTION_CODE` and adds `domainCode: 'DEADSTOCK_NOT_SALEABLE'`, a reason and an enabling tool (`src/farmbench/tools/livestock/registry-livestock.ts:2656-2690`).
- A scoped dead animal id is rejected a second time in `sellLivestock` itself, before revenue is computed (`registry-livestock.ts:2849-2870`), so naming a dead id cannot route around the herd gate.
- The rejection is explicit: a typed code plus `reason: 'deadstock must be disposed of, not sold'`, not a silent no-op. No ledger entry is posted on either rejection path.

## What is broken or missing

- The gate's deadstock source is individual records only; see FB-47-03 for the movement-only edge case.
- Nothing else: the deadstock path is a disposal duty, and the negative test is exactly what the docs describe.

## Fix

No fix beyond FB-47-03.
