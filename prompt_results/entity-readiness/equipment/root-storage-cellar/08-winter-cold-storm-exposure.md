# 8. Winter, cold and storm exposure

## Verdict: Partially functional

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Storm damages structure condition + storm damage | PASS | `applyStructureWeatherDamage` (`infrastructure-assets.ts:1495`) called for `STORM_DAMAGE_EVENT_IDS`/`STRUCTURE_DAMAGE_EVENT_IDS` (`events.ts:1189`), targets all structures when no structureIds/fieldId, reduces `condition`, accumulates `stormDamagePct`, writes `resaleValueCents`. |
| Flood mitigation reachable | PASS | `protectAssetsFromFlood` (`infrastructure-assets.ts:1865`) accepts structure ids (including root store); exposed via `protect_flood_assets` (`registry/infrastructure.ts:1017`) with sandbagging cost when no active flood. Note: during an active flood window protection is free. |
| Frost without protection loses real cwt | PASS | `applyRootFrostExposure` (`crop-quality.ts:505`) runs at Night (`agronomy.ts:2409`) when the `frost` event is active; `rootFrostExposureLossPct = clamp(-tMinC*0.005, 0, 0.05)` shrinks `quantity` and `valueCents` and regrades via `regradedRootGrade`, emits `ROOT_FROST_EXPOSURE`. |
| Frost only on active event | PARTIAL | Trigger is `isEventActive(state.events,'frost')` (`agronomy.ts:1313`); a sub-zero night without a frost event causes no root loss. **RC-11** |
| Frost protection is a real priced action for the 10–30 d clamp | PASS | `manage_storage action=protect_clamp` → `protectClampPaid` (`storage.ts:289`) charges `PROTECT_CLAMP_COST_CENTS = 1200` (storage debit / cash credit), sets `clampCondition: 'protected'`, raises storability by up to 0.1 to 0.95 cap; idempotent (`PRECONDITION_FAILED` when already protected). |
| Event observable + recoverable path | PASS | `ROOT_FROST_EXPOSURE` notice (`crop-quality.ts:530`) → alert mapping `observe-alerts.ts:5607` names `configure_root_store`; clamp overrun alert names `deliver_to_coop`/`sell_spot`. |

## Complete trace

- Public tools: `manage_storage action=protect_clamp`, `protect_flood_assets`, `configure_root_store`, `sell_spot`.
- Engine: `applyStructureWeatherDamage` / `applyFloodAssetExposure` / `applyRootFrostExposure` / `protectClampLot` (`crop-quality.ts:2741`).
- Night caller: `agronomy.ts` Night slot.
- Persisted: `StructureState.condition`, `stormDamagePct`, `floodProtected`; `InventoryStorageQualityState.clampCondition`, `storability`, `storageLossPct`; `NoticeState`.
- Ledger: `protect_clamp` posts `storage` debit / `cash` credit; `protect_flood_assets` sandbagging posts `repairs` debit / `cash` credit when no flood.

## Findings

- **RC-11** (Low) — frost exposure requires an active `frost` event.
- **RC-01** (High) — an agent can set ideal `holdingTempC` during a warm spell.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: storm/flood/frost channels live; weather-only cold gap
