# Verification - 48 used-equipment-sale farmer

## Method

Source-only audit of `/workspace/farmer-bench` under the batch rules: no app run, no dispatcher probe, no live model provider, no test suite. Runtime behavior is marked "not re-probed".

## What was verified (source)

- Condition/value helpers: `assetFullConditionValueCents`, `fullConditionValueCents`, `resaleValueAtCondition`, `withRecomputedResale`, `realisticResaleValueCents`, `machineSaleQuoteCents`, `machineBookValueCents`, `USED_MACHINE_CONDITION`, `machineAgeYears`/`machineAgeYearsAt` (`src/farmbench/engine/machinery.ts:501-710,1900-2015`).
- Sale tool: `sell_machine` registration and handler (`src/farmbench/tools/registry/machinery.ts:1475-1625`), commission/transport (`auctionSettlement`, `machinery.ts:2183-2200`).
- Helper: `sellMachine` (`src/farmbench/engine/equipment-acquisition.ts:83-103`) with its single caller.
- Work-order binding: `boundMachineIds` (`src/farmbench/engine/scheduler/work-orders.ts:1761`) and `MACHINE_IN_USE` returns (`machinery.ts:1352,1524`; `machinery-auction.ts:57,179,411`).
- NAV: machinery bucket (`src/farmbench/engine/scoring.ts:814-817,925,1086`); opening fleet basis (`src/farmbench/engine/scenario.ts:601-640`).
- Observation: asset-sales machine slice (`src/farmbench/engine/observe-views.ts:1445-1455`).

## What was not verified

- No fixed-seed run, no dispatcher invocation, no cash/NAV measurement. **Runtime not re-probed.**
- Profitability of a machinery-trading strategy.

## Evidence summary

| Claim | Evidence | Label |
|---|---|---|
| Condition scales the sale quote | machinery.ts:541-552,618-640 | source-verified |
| Sale posts cash + gain/loss and removes machine | machinery.ts:1518-1591; equipment-acquisition.ts:83-103 | source-verified |
| `MACHINE_IN_USE` blocks bound machines | machinery.ts:1520-1528; scheduler/work-orders.ts:1761 | source-verified |
| Caller price keys ignored | machinery.ts:637-652,1485-1488 | source-verified |
| NAV uses stored resale while sale uses quote | scoring.ts:814-817; machinery.ts:618-640; scenario.ts:601-640 | source-verified |
| Fixed-seed outcome | none executed | runtime not re-probed |
