# Stage 8 — Harvest timing: right, too early, too late

Potato correctly bypasses grain-moisture pricing via the root handling profile; late harvest is priced through cure delay, but early/immature harvest has no penalty and the tuber-water forecast is advisory-only.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Aug 15–Oct 15 window published | committed-artifact | PASS | `potato.json:45-58`; validated by `catalog/crops.ts#parseCropCatalog/validateDateWindow:87-150` |
| `estimateFieldHarvestMoisturePct`/`moistureCoupledHarvestLossPct`/`drydownMoisture`/`moistureDiscountCents` consumed for potato fresh grade | source-verified | FAIL (not applicable by design) | `estimateHarvestMoisture` returns null for root profile (`crop-completion.ts:374-379`); `estimateFieldHarvestMoisturePct` (`harvest-moisture.ts:30`) only grain path; correct "not priced as grain moisture" but no potato-specific moisture path |
| Tuber water 75–80% used in settlement | committed-artifact | PARTIAL | `grain-handling.json:272-277`; only surfaced in `get_storage_status` data (`storage.ts:1489-1491`), not consumed at harvest |
| Late harvest/blight/frost/drydown forecast in `get_field_status` before booking harvester | source-verified | PARTIAL | `observability.ts:295-317` publishes `blightPressure`, `frostDamagePct`, `etDeficitFactor`; no explicit "harvest-in" drydown forecast |
| Too-early penalty (immature, thin skin, low specific gravity, bruise, poor storability) | source-verified | FAIL | `harvestDelayDays = max(0, harvest - maturity)` (`crop-completion.ts:356-364`); early → 0 penalized days in `potatoCureOutcome:96` |
| `potatoCureOutcome` over 10–14 d cure drives grade/storability | source-verified | PARTIAL | `crop-quality.ts#potatoCureOutcome:89-129` (5/8/14/21 d by soil temp); `harvestQualityOverlay:389-409` persists grade/storability |

## Full trace

- **Public tool/action + exact schema.** `harvest_field` (`field_id`, optional `headerId`, `machine_id`, `operator`, `daysDelayed`-style controls; `field_work`, A/E; `registry.ts:277`), `get_field_status`, `get_forecast`. Machine/harvest order creation gates maturity/trafficability (`registry-work-order-harvest.ts`).
- **Registration/availability predicate.** Unique; harvest refuses immature stand/untrafficable field/frost window at order creation (`registry-work-order-harvest.ts:56-110,232-270`).
- **Handler.** `createHarvestWorkOrder` → scheduler completion → `applyCropWorkOrderCompletion:1397` → `harvestQualityOverlay` (potato branch `crop-quality.ts:389-409`) → `harvestToInventory:418`.
- **Engine mutation.** `daysDelayed` (late only) feeds `potatoCureOutcome` → storability/grade (`crop-completion.ts:905-912`, `crop-quality.ts:393-408`); stone dockage (`:915-919`), disease factor (`:1059-1069`), integer cwt lot (`:1152-1184`).
- **Scheduler/Night caller.** `createSchedulerSystem`/`runScheduler` executes harvest (`scheduler/index.ts:1674` gate); nightly storability shrink via `agronomy.ts:1365`.
- **Persisted state + invariants.** Lot `moisturePct` null, `storageQuality.storability/curingDays/storedDay`, `grade`; invariants validate lot ids/quantities and storage clocks.
- **Observation/alert.** `get_field_status` publishes blight/frost/stage/trafficability before harvest booking; no drydown/harvest-in forecast or early-harvest warning.
- **Ledger/NAV settlement.** Lot value = base 1,200¢/cwt × settled factors (`crop-completion.ts:1182-1184`); inventory value enters NAV (`scoring.ts:452-454`).
- **Exact source symbols.** `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct#moistureCoupledHarvestLossPct`, `engine/harvest.ts#drydownMoisture#moistureDiscountCents`, `engine/crop-completion.ts#estimateHarvestMoisture#harvestDelayDays#applyCropWorkOrderCompletion`, `engine/crop-quality.ts#potatoCureOutcome#harvestQualityOverlay`, `tools/registry-work-order-harvest.ts#createHarvestWorkOrder`.
- **Evidence class.** Source-verified; catalog window/tuber profile committed-artifact; runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed PASS. Effective PARTIAL (late penalty live, early absent; correctly not grain-priced). Observable PARTIAL. Settled PASS. Repeatable PASS. F-08 (Medium).

## Stage verdict

**Partially functional.** Grain-moisture mispricing is correctly avoided and late harvest is priced; early/immature harvest and a tuber-water harvest forecast are missing.
