# Findings and fixes — The flower-zone specialist farmer

Re-run against current source on 2026-11-29. Control: seed **1** (recorded, not executed), ruleset **`standard`** with zone claims qualified as **`realism_v1`**-gated (`README.md:14`), scenario **`standard`**, canonical `buildStartingState`, horizon **365 days / 1460 ticks**; runtime **not runtime-probed**. Labels: source-verified / committed-artifact / historical. Economics reported separately and not verifiable from source. No fix applied during this audit.

## Resolved in current source (now-fixed / do not re-report) — source-verified

- **ZO-05 — FIXED.** `engine/zone-observability.ts` now exposes `cutCount`, `flowerGrade`, `vaseLifeDaysRemaining` (`:488-490`) and `buildZoneAlerts` emits a flower-specific alert line with per-zone lot counts and quality (`:619-641`). The prior "no flower cut-count/grade/vase-line" gap is closed. A per-zone `cutsThisYear` counter also exists (`engine/crop-zones.ts:1071`).
- **ZO-06 — FIXED.** `flower_cull` channel (`markets.json:108-122`) accepts cull zone-cut bunches.
- **AUD-03 — FIXED.** `buyerStandingBlock(state, channelId)` before pricing (`market-channels.ts:359`).

## ZO-04 — Medium — zone path is opt-in, not the recorded `standard` route (still reproduces)

**source-verified.** `README.md:14` gates sub-field zones behind `--ruleset realism_v1` (with `--cellM 1|5|10`). The zone tool entries are registered (`get_management_zones` in `tools/registry/advanced-systems.ts:1835`, `get_zone_detail` in `tools/registry/observability.ts:1080`, domain `management_zones`), but under the recorded `standard` control the zone surface is not canonical; the whole-field flower cycle (`applyFlowerHarvestCompletion`) is. Zone-cut claims are therefore reachability-qualified: they require `realism_v1`, and a persona graded on `standard` cannot use zone scope as its primary route.

**Fix (exact symbol):** record `realism_v1` explicitly in this persona's scenario config, or expose zone-scope tools under `standard` in `src/farmbench/tools/registry.ts#availableToolsForState`. **Positive regression:** with `realism_v1` and `--cellM 5`, per-zone flower cuts return distinct lots/counts and alerts. **Negative:** under `standard`, a zone-scoped flower cut is unavailable or ignored.

## AUD-02 — Medium — flowering heat rule has no flower branch (still reproduces)

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1343-1377`) has no flower branch; `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts:595-653`) has no flower key. Per-zone flower quality is only generically heat-weighted.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES`. **Positive regression:** a hot zone lowers flower grade/price vs a cool control. **Negative:** both grade identically.

## AUD-01 — Low — stale prompt premise (not a source defect)

**source-verified / committed-artifact.** `FLOWER_CROP_IDS` (`catalog/schemas.ts:68`), `flower-contract.ts` unit/grade/cut gates, and `CHANGELOG.md:7` confirm the enterprise, and flowers are valid zone crops (`crop-zones.ts` flowerCycle). Prior reports are **historical** leads only.

**Fix (exact symbol):** regenerate the premise of the scenario prompt (out of scope here); keep `lat.md/flowers.md` as the map. **Positive:** source scan resolves every cited flower/zone symbol. **Negative:** pre-flower commit resolves none.
