# 7. Decision effect

Prompt question: **does refreshing a stale item change a work order or settled outcome?**

## Imagery → settlement chain

1. `apply_imagery_prescription` (`tools/registry/imagery.ts:57`) calls `imagery.ts#applyImageryPrescription` (line 264).
2. The helper refuses an expired reading (`imageryFresh` → `infoNotExpired`) and, when fresh, calls `setVariableIrrigation` (`variable-irrigation.ts:136`) with `imageryAdvice(order).irrigationFactor` across the field's management zones.
3. That writes `field.variableIrrigation`. The live settlement path `applyIrrigateCompletion` (`water-rights.ts:1726`, called from `crop-completion.ts:1775` when an irrigation work order completes) calls `settleVariableIrrigation(field, appliedMm)` (line 1890), which computes per-zone `effectiveMm = appliedMm * factor`; the acreage-weighted `effectiveMm` is added to `field.soil.waterMm` (retainedMm), which drives ET water stress and harvest yield.
4. `applyImageryPrescription` also posts a 45,000-cent ledger debit to labor/cash.

So refreshing a stale reading is what enables the prescription that actually settles water and yield. A stale reading is refused, so the settled input stays at the prior factor.

## Advice → gate/settlement chain

- Delivered advice signals are consumed by `market-advice.ts#adviceSaleDecision` and `#adviceSignalFresh` (which calls `infoNotExpired`).
  - Work-order gate: `registry-work-orders.ts:1019` (caller `signalRef`) and `:1131` (all delivered signals) block a `storm` launch with `LIGHTNING_WINDOW` and a `frost` harvest with `FROST_RISK`; a stale signal is ignored (not decision-usable).
  - Sales gate: `tools/registry/markets-tool-sell-spot.ts:152` uses `adviceSaleDecision` (fresh signal can move quote only inside `ADVICE_SALE_PRICE_CAP_BPS`).
  - Contract rails: `adviceBasisLockDecision` (`tools/registry/markets.ts:977`) and `adviceHtaDecision` (`marketing-contracts.ts:872`).
- `buy_machine` (`tools/registry/machinery.ts:1060`) refuses a stale persisted equipment recommendation with `STALE_ADVICE` + `enablingTool: 'get_advice'`; a fresh recommendation allows the purchase.

## Runtime probe (seed 1)

- Day 15 (fresh): `apply_imagery_prescription` returned `OK`, `costCents: 45000`, writing the VRI multipliers.
- Day 16 (stale): `apply_imagery_prescription` returned `PRECONDITION_FAILED`; the refusal is at the point of effect.
- `get_advice(adviceReadId=<expired>)` returned `STALE_ADVICE` with `enablingTool: "get_advice"`.

## Verdict

**Works: the decision effect is real, not cosmetic.** A fresh imagery prescription changes a settled irrigation/dry-matter outcome; a stale one is refused. A fresh advice read/recommendation is what a work-order or purchase gate will consume, and expiry is checked at use.

## Evidence

- `source-verified`: chains above.
- `test-verified`: `tests/unit/engine/imagery.test.ts > advice is bounded and a prescription changes real VRI multipliers` passes.
- `runtime-probed`: day 15 OK vs day 16 PRECONDITION_FAILED; stale advice lookup.
