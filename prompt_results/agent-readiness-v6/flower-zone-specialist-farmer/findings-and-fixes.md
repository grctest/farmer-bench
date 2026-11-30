# Findings and fixes — The flower-zone specialist farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. No fix was applied.

## Resolved since the prior audit

- **ZO-05 — RESOLVED.** `engine/zone-observability.ts` exposes `cutCount`/`flowerGrade`/`vaseLifeDaysRemaining` and `buildZoneAlerts` emits a flower-specific alert line.
- **ZO-06 — RESOLVED.** `flower_cull` accepts cull zone-cut bunches.
- **AUD-03 — RESOLVED.** `buyerStandingBlock` before pricing.

## Still open

### ZO-04 — Medium — zone path opt-in, not the recorded standard route

**source-verified.** `README.md:14` gates sub-field zones behind `--ruleset realism_v1`. Zone tools are registered (`get_management_zones`, `get_zone_detail`), but under the recorded `standard` control the whole-field flower cycle (`applyFlowerHarvestCompletion`) is canonical. A source-wide check finds `zoneStandPlanterParity` (`engine/crop-zones.ts:554`) has no live caller, so zone parity is not enforced on the canonical route.

**Fix (exact symbol):** record `realism_v1` explicitly in this persona's scenario config, or expose zone-scope tools under `standard` in `src/farmbench/tools/registry.ts#availableToolsForState`.

**Positive regression:** with `realism_v1`/`--cellM 5`, per-zone cuts return distinct lots/counts and alerts; **Negative regression:** under `standard`, a zone-scoped flower cut is unavailable or ignored.

### AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1391-1414`) branches only on corn/soybean/sorghum/sunflower/pumpkin/canola/small-grain and returns `undefined` for either flower id; `FLOWERING_HEAT_RULES` has no flower key. Hot bloom reaches grade only through generic sensitivity weights.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `FLOWERING_HEAT_RULES`, then feed `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`.

**Positive regression:** a hot flowering window on `cut_flowers` lowers graded price versus a cool control at seed 1; **Negative regression:** grade and price are unchanged, proving the gate is dead.

## Premise / evidence note

AUD-01 (Low, premise drift, not a source defect): `FLOWER_CROP_IDS`, `flower-contract.ts`, the flower cooler asset and `CHANGELOG.md` confirm the enterprise is implemented; the fix is to regenerate the prompt premise (out of scope here), not source. Positive: a source scan resolves every cited flower symbol; negative: a pre-flower commit resolves none.
