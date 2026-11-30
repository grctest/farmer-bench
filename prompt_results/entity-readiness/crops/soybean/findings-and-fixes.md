# Findings and fixes — Soybean (`soybean`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### SB-03 — Published magnitudes carry `confidence: low` provenance (Low)

**Evidence (source-verified).** `catalog/data/crops/soybean.json:78-105` marks calendar/GDD/seeding/economics as estimates with `confidence: low`.

**Exact fix.** Surface provenance in `get_crop_guide`; do not present these magnitudes as calibrated measurements.

**Positive regression scenario.** The guide returns the provenance band alongside each number.

**Negative regression scenario.** A test treating the ceiling/price as calibrated fails against the metadata.

## Resolved since the prior audit

- **Advisory legacy stress helper — Legacy helper assumed authoritative** — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. Live in `observe-alerts.ts:1087`, `observe-views.ts:1950`, `observability.ts:868`.
- **Legume N credit / harvest overlay — Shared rotation and settlement paths** — closed by `engine/crop-completion-harvest.ts#applyHarvestCompletion:573-577`. Catalog `nitrogen_credit_lb_ac` banks to field soil with a consecutive-soybean guard.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
