# 95 Verification (method & limits)

- **No bash/shell, tests, lint, typecheck, lat check, scripts or providers.** Read/glob/grep/
  lat_locate only; writes only under this folder. **Runtime NOT re-probed** (seed `1` recorded
  example only); no dispatcher-success claim is made.
- Docs: prompt 95 in full; `README.md`/`CHANGELOG.md`; `lat.md/flowers.md` full; targeted greps
  of `crops.md`, `catalog-domains.md`, `land-water.md`, `marketing-channels.md`, `scheduler.md`,
  `spatial-*.md`, `tools.md`. §1-named `agent-readiness.md`/`remediation-state.md`/
  `code-quality-improvements.md`/`navigation.md` are absent under `lat.md/` (glob-verified);
  `lat_locate` returned no matches (index unavailable) — direct reads used.
- Grep-verified live paths: `CROP_IDS`/`FLOWER_CROP_IDS`, `FL-${order.id}`, `varietiesForCrop`,
  `recordCropPlan` refusal, `rotationAcceptance`+host groups, `runScheduler`/
  `flowerHarvestHeaderAllowed`, `consumeInventoryQuantity`, channel/unit gates in
  `sell_direct` + specialty settlement, `flowerEnterpriseBudget`, `NavBreakdown` field list.
- Runtime-unverified: actual cross-channel rejection responses, labour contention outcomes,
  second-year oilseed+flower coexistence.
