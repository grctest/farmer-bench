# Findings and fixes — The flower-zone specialist farmer

Re-run against current source on 2026-11-28. Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (zones are an opt-in `realism_v1` capability — `README.md:14`; zone findings below are evaluated against `realism_v1` and labelled); opening scenario **`standard`**; horizon **365 days / 1460 ticks**. No probe or live provider (no authorization) — runtime **not runtime-probed**. Labels: **source-verified**, **committed-artifact**, **historical**. Economics separate and **not verifiable**. No fix applied during this audit.

## Resolved in current source (now-fixed / do not re-report) — source-verified

- **AUD-03 — FIXED.** `sell_direct` calls `buyerStandingBlock(state, channelId)` before pricing (`tools/registry/market-channels.ts:359-370`). Do not re-report.
- Prompt premise (no flower crop id / stem unit) is false in current source — see AUD-01. (Flowers are also valid zone crops.)

## AUD-01 — High — stale premise, not a source defect

**source-verified.** `FLOWER_CROP_IDS` (`catalog/schemas.ts:68`), `flower-contract.ts` unit/grade/cut gates and `markets.json` `florist_direct` confirm the implemented enterprise; `CHANGELOG.md:7` records it (**committed-artifact**). Prior reports are **historical**.

**Fix (exact symbol):** regenerate the premise of `prompts/scenario-prompts/92-99-*.md` (out of scope here). **Positive:** source scan resolves every cited flower symbol. **Negative:** pre-flower commit resolves none.

## AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1338-1372`) branches only on corn/soybean/sorghum/sunflower/pumpkin/canola/small-grain; `FLOWERING_HEAT_RULES` (`engine/timing-curves.ts:595`) has no flower key. Flower heat reaches quality only via generic weights.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and keys in `engine/timing-curves.ts#FLOWERING_HEAT_RULES`. **Positive:** hot bloom lowers flower grade/price. **Negative:** unchanged.

## ZO-04 — High — zone path is opt-in, not the `standard` canonical route

**source-verified.** `README.md:14` gates sub-field zones behind `--ruleset realism_v1`. Under the recorded `standard` ruleset the zone tool surface is not canonical; the whole-field flower cycle (`engine/crop-completion.ts#applyFlowerHarvestCompletion`) is. Zone-cut claims are reachability-qualified: they require `realism_v1` (and `--cellM`), and a persona graded on `standard` cannot use zone scope as its primary route.

**Fix (exact symbol):** record `realism_v1` explicitly in this persona's scenario config, or expose zone-scope tools under `standard` in `src/farmbench/tools/registry.ts#availableToolsForState`. **Positive:** with `realism_v1` and `--cellM 5`, per-zone flower cuts return distinct lots/counts. **Negative:** under `standard`, a zone-scoped flower cut is unavailable or ignored.

## ZO-05 — Medium — no flower cut-count / grade / vase-life zone alert line

**source-verified.** `buildZoneAlerts` (`engine/zone-observability.ts`) has no flower cut-count, grade or vase-life field; `domainObservationAlerts` (`engine/observe-alerts.ts`) has no flower-specific alert; `get_zone_detail` (`tools/registry/observability.ts`) exposes only generic stand state. Per-zone cut parity must be reconstructed from lots, not read directly.

**Fix (exact symbol):** add flower cut-count/grade/vase-life fields to `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` and the zone detail view in `tools/registry/observability.ts`. **Positive:** a second cut in zone B raises its reported cut count to 2 while zone A stays 1. **Negative:** zone detail does not change after a cut.

## ZO-06 — High — no cull outlet for zone-cut rejects

**source-verified.** No channel in `markets.json` accepts `cull`; `lat.md/flowers.md:43,47` advertises a nonexistent `flower_cull` channel. Zone cuts that grade cull have no live outlet.

**Fix (exact symbol):** add a `flower_cull` bunch channel in `catalog/data/markets/markets.json`. **Positive:** cull zone-cut bunch sells once. **Negative:** rejected (current behavior).
