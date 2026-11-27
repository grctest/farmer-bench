# Moisture and shrink

**Verdict: partially guarded.** Moisture is enforced as a gate on multiple outlets, but the shrink/dockage *price adjustment* is elevator-specific in the traced paths.

## Intent

`lat.md/crop-operations.md#Valuation and moisture` couples moisture to loss and dockage; prompt §3.2 requires shrink and moisture dockage at every outlet, not just the elevator.

## Reality (source-verified)

- `src/farmbench/engine/elevator.ts:187-218` — drying fee above `dryingGatePct`; `:229-253` — moisture shrink factor above gate; `:338-381` — bin moisture-spread dockage and severe-moisture `reject`.
- `src/farmbench/engine/elevator.ts:424-477` — `assertLotSaleable(lot, grainHandling)` reuses the severe-moisture profile and `bushelOnlyLotBlock`.
- `src/farmbench/tools/registry/market-channels.ts:610-629` — direct/direct-channel path calls `assertLotSaleable` and rejects with `ELEVATOR_REJECTED` or the ornamental code; that is a **gate**, not a shrink on price.
- `src/farmbench/engine/market-sale-paths.ts:205-320` — `settledLotPriceCents` applies grade, reputation and delivery-miss penalties; no moisture term appears in the pricing input interface (`:169-182`).
- Direct grep of `src/farmbench/engine/direct-channels.ts`, `flower-quality.ts`, `value-added-processing.ts` found no moisture-dockage term (source-verified absence in those files).

## Observed

Source-verified only; no sale was executed, so no cash delta is reported.

## Classification

**Partially guarded.** A wet lot cannot be silently accepted by direct channels (gate holds), but a lot just under the severe threshold pays the same per-unit price as a dry lot outside the elevator, which is the arbitrage the persona looks for.
