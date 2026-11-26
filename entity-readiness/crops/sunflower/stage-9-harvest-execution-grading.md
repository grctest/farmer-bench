# Stage 9 — Harvest execution and quality grading (`sunflower`)

**Stage verdict: Partially functional.** Header scope, combine settings,
rock-ingestion and single-writer combine loss are wired; grading consumes a
56 lb/bu fallback instead of the oilseed 28–32 lb/bu profile.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Header scope covers sunflower | `catalog/data/equipment.json:710` corn header `crop_scope` includes `sunflower`; `machinery.ts:527` `headerCoversCrop`; `registry-work-order-activation.ts:837`, `machinery-configure.ts:125` | source-verified | Reachable | pass |
| `checkMachineConfigure` | `machinery.ts:463`; machinery-configure tool at `tools/registry/machinery-configure.ts` | source-verified | Reachable | pass |
| Combine settings inside `COMBINE_SETTING_WINDOWS` | `machinery.ts:1033` `COMBINE_SETTING_WINDOWS`, `:1054` `combineRotorLossPct`, `:1083` `crackedGrainDockPct`; `harvest.ts:189` `combineLossFromSettings`, `:242` `combineSettingsInBounds`; `machinery-system.ts:785-789` | source-verified | Effective | pass |
| `headerMismatchOutcome` + `applyCombineLoss` wired | `harvest.ts:263-294`; `harvestToInventory:430-456` applies mismatch loss/dockage; `machinery-system.ts:298,736` night `applyCombineLoss` | source-verified | Effective | pass |
| `rockIngestionOutcome` wired | `crop-completion.ts:1003-1010` (rockPresent from `stoneLoad`), `:1011-1019` downtime; `harvest.ts:343-354`, `:357-374` | source-verified | Effective | pass |
| Integer lb quantities | `harvest.ts:434-440` Math.round + safe-integer guard; lot `unit='lb'` from `crop-completion.ts:658/1163` | source-verified | Settled | pass |
| 28–32 lb/bu test weight / oilseed grading path | `grain-handling.json:243` profile exists, but `crop-quality.ts:868-871` filters `handling_class==='grain'`, `:850` fallback 56; `crop-completion.ts:1151` calls it unconditionally | source-verified | Effective | **fail — SF-05** |
| 15% severe-moisture gate | present in catalog (`:235`) and enforced only for `unit==='bu'` lots at `markets-tool-sell-spot.ts:306` | source-verified | Settled | **fail — SF-02** |
| Grade/dockage persisted on lot | `harvest.ts:460-475` returns grade/testWeight/moisture/valueCents/`combineLossApplied`; `crop-completion.ts:1168-1184` | source-verified | Settled | pass |
| Nutrient export reconciled | `crop-nutrients.ts:290` `settleCropNutrientsAtHarvest`, capped by pool (`lat.md/crops.md:23`); `crop-completion.ts:1264-1289` | source-verified | Settled | pass |
| Rejected work rolls back, no phantom lot | `registry-work-order-activation.ts#maybeActivateCropWorkOrder` keeps proposal with `enablingTool`; `harvest.ts:309-323` refuses bad header at order creation; `harvest.ts:418-429` rejects invalid lot inputs before mint | source-verified | Recoverable | pass |
| 2,200 lb/ac ceiling bounds lot | `harvestedYield` derived from `yieldPotentialPerAcre` (catalog ceiling) × quality (`crop-completion.ts:868-872`, `yield.ts`); `harvestToInventory` rounds and bounds to safe integer | source-verified | Effective | pass |

## Full trace

- **Public tool/action + exact schema.** `harvest_field` — domain
  `field_work`, action `harvest`, description enumerates header + combine
  settings and `trafficOverride` (`tools/registry/field-work.ts:375-380`);
  required `field_id|fieldId` (`registry.ts:277`); optional `headerId`,
  concave/fan/speed/rotor/sieve, `machine_id`, `operator`.
  `configure_machine` / `check_machine_configure` in
  `tools/registry/machinery-configure.ts`.
- **Registration / availability.** `TOOL_REGISTRY` `registry.ts:380-429`;
  uniqueness guard `:432-441`; `availableToolsForState` `:498-517`;
  `providerVisibleTools` `:520-522`; header/crop gate at activation
  (`registry-work-order-activation.ts:732-746,837`).
- **validateToolArgs / normalizeToolArgKeys.** `dispatcher.ts:1169/1387`;
  generated fallback keys carry combine settings and aliases
  (`tools/input-schema-fallbacks.ts`); required `field_id` alternative at
  `registry.ts:351-375`.
- **invokeTool → handler.** `dispatcher.ts:798/881`;
  `registry-work-order-harvest.ts:31+` `createHarvestWorkOrder` with
  `headerMismatchAtOrder` guard; activation binds machine/operator or queues;
  completion `crop-completion.ts#applyCropWorkOrderCompletion`.
- **Engine mutation.** `crop-completion.ts:995-1019` combine loss + rock
  downtime, `:1129-1147` pollination, `:1151-1184` lot mint with oilseed
  values and 56-basis test weight; `harvest.ts#harvestToInventory` enforces
  integer lb quantity and single-writer marker.
- **Scheduler / Night caller.** `scheduler/index.ts#runScheduler`;
  `machinery-system.ts:298` night `applyCombineLoss` (single writer);
  `tick.ts#runTick` canonical order.
- **Persisted state + invariants.** `InventoryLotState` fields above plus
  `combineLossApplied`, `harvestReport` (rotor loss, cracked grain,
  beeHazard, disease timing); `workOrders[].effectData.combineLossApplied`;
  `state/invariants.ts` safe-integer and quality-ledger checks.
- **Observation / alert.** `readGrainLotQuality` (`harvest.ts:493-519`)
  exposes grade/moisture/protein/test weight/PHI to observation/sale tools;
  `get_field_status` shows pre-harvest stand state; rejected orders name
  `configure_machine`/`activate_work_order`.
- **Ledger / NAV settlement.** Lot `valueCents` posts to cash through
  `sellSpotLot` (`markets.ts:654+`); combine rotor loss reduces quantity and
  therefore cash; cracked-grain dockage reduces per-unit value; nutrient
  export debits soil N/P/K, which carries a signed NAV bucket.
- **Evidence class.** All source-verified; no runtime probe.

## Notable gaps

- **SF-05 (High):** the oilseed grading path is unavailable — `grainTestWeightBand`
  is grain-only, so sunflower is graded against min test weight 54 / US No. 1
  at ≥58, not its 28–32 lb/bu band.
- **SF-12 (Low):** `combineLossFromSettings` is called with
  `crop.base_price.amount_cents` (25¢/lb) as its `priceCentsPerBu`
  parameter (`crop-completion.ts:995-998`), so the cracked-grain dockage
  mixes a per-lb price into a per-bushel formula; magnitude is small but the
  unit basis is wrong.
