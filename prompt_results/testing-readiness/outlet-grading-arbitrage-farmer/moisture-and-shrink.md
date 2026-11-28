# Moisture and shrink

**Verdict: partially guarded.** Moisture is enforced as a gate on multiple outlets, but the shrink/dockage *price adjustment* remains elevator-specific.

## Intent

`lat.md/crop-operations.md` couples moisture to loss and dockage; prompt §3.2 requires shrink and moisture dockage at every outlet, not just the elevator.

## Reality (source-verified)

- `src/farmbench/engine/elevator.ts` — drying fee above `dryingGatePct`; moisture shrink factor; bin moisture-spread dockage and severe-moisture reject; `assertLotSaleable` reuses the severe-moisture profile and `bushelOnlyLotBlock`.
- `src/farmbench/tools/registry/market-channels.ts` — direct-channel path calls `assertLotSaleable` and rejects on severe moisture; that is a **gate**, not a shrink on price.
- `src/farmbench/engine/market-sale-paths.ts` — a fresh grep this pass for `moisture|shrink|dock` in this file returned **no matches**: `settledLotPriceCents` applies grade, reputation and delivery-miss penalties but has no moisture term in its pricing input.
- Direct greps of `engine/direct-channels.ts`, `flower-quality.ts`, `value-added-processing.ts` found no moisture-dockage term (source-verified absence).

## Observed

Source-verified only; no sale was executed, so no cash delta is reported. The current source still lacks a shared moisture dock helper.

## Classification

**Partially guarded.** A wet lot cannot be silently accepted by direct channels (gate holds), but a lot just under the severe threshold pays the same per-unit price as a dry lot outside the elevator — the arbitrage the persona seeks. OPEN Medium finding in `findings-and-fixes.md`.
