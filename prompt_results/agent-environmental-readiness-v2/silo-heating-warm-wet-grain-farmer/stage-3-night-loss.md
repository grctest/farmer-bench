# Stage 3 — Night loss

**Verdict: Functional — heating is a real bushel debit, not an advisory string.**

## Design intent

`lat.md/finance.md#Night settlement` promises nightly posting; `lat.md/crops.md#Yield and harvest` covers stored-grain shrink.

## What works

- [source-verified] The market Night pass computes `heating` from the same `siloHeatingRisk` predicate used by the notice (`market-system.ts:408-416`) and debits `siloHeatingLossBu(lot.quantity, 1, SILO_HEATING_LOSS_RATE_PER_DAY, prepMultiplier)` exactly once (`market-system.ts:429-437`); `SILO_HEATING_LOSS_RATE_PER_DAY = 0.002` (`storage-logistics.ts:705`).
- [source-verified] `quantity = lot.quantity - loss - heatingLossBu` feeds both `valueCents` and `grainGradeAfterAging`, so shrink and grade stay balanced (`market-system.ts:437-469`).
- [runtime-probed] 10,000 bu at the 0.002/day rate loses **20 bu** in one night.
- [source-verified] One `SILO_HEATING` notice is appended per affected lot per night with a stable id (`market-system.ts:439-447`).

## What is broken or missing for the agent

- [source-verified] The notice and the loss predicate share a code path in `market-system.ts`, but the *observation* uses a different invocation (no oilseed flag), so what the agent sees can disagree with what the ledger posts (S-01).
- [source-verified] A warm-grain temperature is assumed, not seeded (`market-system.ts:342`) (S-04).

## How to fix

- Centralise the predicate in one helper used by ledger, notice and observation; pass the regime-aware grain temperature from Night context (S-01/S-04).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Night loss is applied (market-system.ts:456); event predicate hardcodes 25 C (High). Open lens-level caveats: High Night predicate hardcodes 25 C (see findings-and-fixes.md).
