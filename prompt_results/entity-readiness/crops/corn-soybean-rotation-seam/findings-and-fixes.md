# Findings and fixes — Corn-to-soybean rotation seam (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### CS-02 — Rotation acceptance gives penalty relief only, no absolute legume bonus (Medium)

**Evidence (source-verified).** `field-history.ts#rotationAcceptance:107-157` always returns `penaltyFactor = max(0.7, 1 - intervalPenalty - consecutivePenalty)` and `plantingRotationQuality:567-578` forwards it, so soybean after corn is neutral (1.0). A separate +2% quality credit exists in `crop-quality.ts#refinedRotationQualityFactor:614` via `rotationQualityCreditEligibleSuccessor:607`.

**Exact fix.** If an absolute bonus is intended, multiply the successor factor by 1.02 in `field-history.ts#plantingRotationQuality` when the immediate predecessor is a legume; otherwise document 'relative relief from penalty'.

**Positive regression scenario.** Soybean after corn receives 1.02 initial quality while corn-after-corn receives 0.96.

**Negative regression scenario.** A caller cannot set `initialQuality` directly to bypass the history-derived factor.

## Resolved since the prior audit

- **CS-01 — Continuous-corn penalty had no live harvest caller** — closed by `engine/crop-completion-harvest.ts:555-560`. `harvestedYield` now receives `{ fieldHistory: field.fieldHistory, cropId: crop.id }`; `yield.ts#continuousCornYieldFactor:336` is live at settlement.
- **CS-03 — Once-per-crop-year history dedupe helper had no caller** — closed by `engine/crop-completion.ts:1376`. `withFieldHistoryOncePerCropYear` (`field-history.ts:55`) is imported and called on completion.
- **History write / nutrient hand-off — Cross-year carry-over verified** — closed by `engine/field-history.ts:17-29,65-89 / engine/crop-completion-harvest.ts:561-577`. Four-row bound, `cropHistorySequence`/`yearsSinceHistoryCrop`, N debit and consecutive-soybean-guarded credit are live.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
