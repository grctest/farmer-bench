# Findings and fixes — Winter wheat (`winter_wheat`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### WW-01 — Harvest window is unreachable in a 365-day horizon (Critical)

**Evidence (source-verified).** `catalog/data/crops/winter_wheat.json:48-57` sets a Jul 5-20 harvest window with `year_offset:1`; `catalog/crops.ts#cropCalendarWindow:269-281` shifts the end day by `yearOffset * 365` and `tools/registry-work-order-harvest.ts:174-189` compares `absoluteDay` against `365 + startDay`, so the only valid harvest days are ~551-566. The standard run ends at day 365.

**Exact fix.** Either set `catalog/data/crops/winter_wheat.json#harvest.year_offset` to 0 with an in-season window, or run/require a 730-day horizon for this crop and keep the `registry-work-order-harvest.ts:174-189` ordinal comparison.

**Positive regression scenario.** With a 730-day horizon a planted winter wheat stand is harvestable on day 551-566.

**Negative regression scenario.** In the standard 365-day run the harvest work order returns `OUTSIDE_HARVEST_WINDOW` and no lot is minted.

### WW-04 — Published magnitudes carry `confidence: low` provenance (Low)

**Evidence (source-verified).** `catalog/data/crops/winter_wheat.json:73-100` marks magnitudes as estimates with `confidence: low`.

**Exact fix.** Keep provenance surfaced in `get_crop_guide`.

**Positive regression scenario.** The guide returns the provenance band alongside each number.

**Negative regression scenario.** A test treating the ceiling/price as calibrated fails against the metadata.

## Resolved since the prior audit

- **Advisory legacy stress helper — Legacy helper assumed authoritative** — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. Live in observation/view/tool paths.
- **Winter wheat vernalization authority — Stage authority symbol drift** — closed by `engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS:134 / #stageForStandGdd:563`. Current exported stage authorities are used by the stand-advance path.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
