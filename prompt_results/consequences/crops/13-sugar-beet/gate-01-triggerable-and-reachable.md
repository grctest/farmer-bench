# Gate 1 — Triggerable and reachable (sugar beet)

Verdict: **supported** for planting, harvest, clamp storage and sale; **partial** for defoliation
and plow enforcement.

## Trace tuple

- Public tool/action and schema: `plant_field` (`sugar_beet`, 55,000 seeds/ac), `harvest_field`
  (lifter binding), `store_root_crop`, `protect_clamp` (manage_storage), `sell_spot` /
  cooperative sale.
- Registration/availability: `tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`;
  `sugar_beet` in `catalog/schemas.ts#CROP_IDS`, `catalog/crops.ts#SPECIALTY_CROP_IDS`.
- Handler: `crop-completion.ts#applyPlantCompletion`,
  `crop-completion-harvest.ts#applyHarvestCompletion`,
  `tools/registry/storage.ts#store_root_crop`, `#protectClampPaid`.
- Engine mutation: stand; lot `sugarContentPct`/`tarePct`/`grade`/`storageQuality`
  (`storability`, `clampCondition`, `curingDays`), inventory, `plowRequiredNext`.
- Scheduler/Night: `crop-quality.ts#advanceStoredCropQuality` (sugar/tare decay); `market-system.ts`
  shrink.
- Persisted state: `CropStand`, `InventoryLotState.storageQuality`, `fieldHistory`.
- Observation/alert: field status sugar/tare view (`tools/registry/observability.ts:991`),
  root holding alerts, plow alert.
- Recovery: protect clamp, sort, feed diversion, till.
- Buyer/disposal gate: `settledLotPriceCents` → `cropQualityRefusal` → settlement ticket.
- Ledger/NAV: seed/N/fuel/clamp/sale postings; `computeNav`.
- Exact symbols: `sugarBeetQuality`, `sugarBeetStorability`, `settledLotPriceCents`.
- Evidence class: **source-verified**.

## Reachability notes

- Wrong window: committable; calibrated `sugar_beet` window Apr 1–20, 0.8%/day late from Apr 21,
  final day 130.
- Skipped harvest into freeze: stand persists; frost hardiness 2 °C (`water-rights.ts:1198`).
- Defoliation: no engine action exists (`beet_defoliator_lifter` appears only as a machinery
  mapping) — see SB-4.
- Generic lifter: scope is checked at work-order binding; a non-beet lifter harvest prices 6%
  tare/breakage (`crop-completion-harvest.ts:1145-1154`).
- Runtime dispatch not re-probed.
