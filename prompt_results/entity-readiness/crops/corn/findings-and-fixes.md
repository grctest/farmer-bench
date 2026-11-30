# Findings and fixes — Corn (field) (`corn`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### CR-08 — Published magnitudes carry `confidence: low` provenance (Low)

**Evidence (source-verified).** `catalog/data/crops/corn.json:73-102` marks calendar/GDD/seeding/economics as `estimate` or `fs25_reference` with `confidence: low`.

**Exact fix.** Keep provenance surfaced in `get_crop_guide`; do not present these magnitudes as calibrated local measurements.

**Positive regression scenario.** `get_crop_guide` returns the provenance band alongside each number.

**Negative regression scenario.** A test treating the ceiling or price as a calibrated measurement fails against the published metadata.

## Resolved since the prior audit

- **CR-01 — `storage_sensitive` flag ignored by engine mirror** — closed by `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS:250-261`. Mirror includes corn; `parseCropCatalog:133-140` enforces it and `crop-quality.ts`/`market-system.ts` consume the 1.5x multiplier.
- **CR-03 — Legacy stress helpers advisory-only** — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. Called from `observe-alerts.ts:1087`, `observe-views.ts:1950`, `observability.ts:868`; water stress reaches published diagnostics. Legacy `waterStressFactor:89`/`lodgingLossFactor:714` remain advisory but are no longer the authority.
- **Caller-controlled pricing / seed charging / mulch / grain profile — Shared remediation items** — closed by `engine/market-sale-paths.ts#settledLotPriceCents:206`. See re-verified list below.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
