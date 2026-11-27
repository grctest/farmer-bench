# Stage 8 — Harvest timing: right, too early, too late (`sunflower`)

**Stage verdict: Partially functional.** The oilseed moisture model, wet-loss
and shatter curves are live at settlement; the promised bushel-based moisture
discount/drydown cash path and the 28–32 lb/bu test-weight basis do not reach a
sunflower lot.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Harvest window Oct 1–Nov 10 | `catalog/data/crops/sunflower.json:45-58`; `catalog/crops.ts:113-120` date-window validation | source-verified | Exposed | pass |
| Field moisture 15–25%, ideal/safe 8–10% | `catalog/data/grain-handling.json:226-243` oilseed profile (typical 15–25, ideal 8–10, safe 8–10, severe 15) | source-verified | Exposed | pass |
| `estimateFieldHarvestMoisturePct` consumed | `harvest-moisture.ts:30-54`, `:136`, `:265`; called from `crop-completion.ts:367-413` `estimateHarvestMoisture` (oilseed class accepted at `:374-379`) | source-verified | Effective | pass |
| Wet/delay + shatter loss consumed | `crop-completion.ts:838-872` (`moistureCoupledHarvestLossPct` from `harvest-moisture.ts:342`; `shatterLossFactor` from `timing-curves.ts:497`) | source-verified | Effective | pass |
| `moistureDiscountCents` / `drydownMoisture` at settlement | `harvest.ts:136`, `:91`; only reached through `moistureSettlementPreview` (`harvest.ts:528-545`) → `observe-views.ts:400`/`observe.ts:1015` preview, not cash; elevator fee/shrink gates skip lb lots (`markets-tool-sell-spot.ts:331,358`) | source-verified | Effective | **fail — SF-02** |
| 28–32 lb/bu basis in moisture model/grading | catalog profile has it; `crop-quality.ts:864-882` `grainTestWeightBand` filters `handling_class==='grain'` and falls back to 56 (`crop-quality.ts:850`) | source-verified | Effective | **fail — SF-05** |
| 15% severe-moisture gate at sale | `markets-tool-sell-spot.ts:304-327` requires `lot.unit === 'bu'`; sunflower lot unit `'lb'` (`crop-completion.ts:658`) bypasses rejection | source-verified | Settled | **fail — SF-02** |
| Drydown forecast before booking combine | `get_field_status` predicted harvest moisture (`observability.ts:348-357`); `moistureSettlementPreview` in observation (`observe.ts:1015`) | source-verified | Observable | pass |
| `lodgingLossFactor` consumed at settlement | `timing-curves.ts:514`; callers only `validity/metamorphic.ts:120` (no production caller) | source-verified | Effective | **partial — SF-14 note** |

## Full trace

- **Public tool/action + exact schema.** `harvest_field` (`field_work`,
  phase `M/A/E` via `tools/registry/field-work.ts:375-380`; required
  `field_id|fieldId` at `registry.ts:277`; optional `headerId`, combine settings
  `cylinderConcaveMm|concaveClearanceMm`, `fanRpm|fanSpeedRpm`,
  `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`, `trafficOverride`,
  `machine_id`, `operator`). `get_field_status` and `get_observation` publish
  the drydown forecast.
- **Registration / availability.** `TOOL_REGISTRY` `registry.ts:380-429`;
  uniqueness guard `:432-441`; `availableToolsForState` `:498-517`;
  `providerVisibleTools` `:520-522`; `harvest_field` phase-gated by
  `isToolAvailableInPhase` (`registry-types.ts`).
- **validateToolArgs / normalizeToolArgKeys.** `dispatcher.ts:1169`; aliases
  at `:1387`; combine settings admitted through typed fallback keys
  (`tools/input-schema-fallbacks.ts`) and closed required alternatives at
  `registry.ts:351-375`.
- **invokeTool → handler.** `dispatcher.ts:798/881`;
  `createHarvestWorkOrder` (`registry-work-order-harvest.ts`), header gate
  `headerMismatchAtOrder` (`harvest.ts:309`), activation binding
  (`registry-work-order-activation.ts:832-837`), completion
  (`crop-completion.ts#applyCropWorkOrderCompletion`).
- **Engine mutation.** `crop-completion.ts:367-413` estimates moisture from
  the oilseed profile and weather; `:838-872` applies wet-loss and shatter;
  `:1152-1184` mints a lot with `unit:'lb'`, realized `testWeight` from
  `grainTestWeightBand` (56-basis for sunflower — SF-05), grade from
  `harvestGrade` and `valueCentsPerUnit = 25¢ × settledValueFactor`.
- **Scheduler / Night caller.** `scheduler/index.ts#runScheduler` runs the
  harvest order; `tick.ts#runTick` agronomy pass; post-harvest Night shrink
  **skips the lb lot** (`market-system.ts:293-298`) — see stage 11.
- **Persisted state + invariants.** `cropStand.harvestMoisturePct`,
  `InventoryLotState.quantity` (integer lb), `moisturePct`, `testWeight`,
  `grade`, `valueCents`, `combineLossApplied` (`harvest.ts:9-20` single writer);
  `state/invariants.ts` safe-integer sweeps.
- **Observation / alert.** predicted harvest moisture, stage, hot days,
  `grainLotQuality` read (`harvest.ts:493` `readGrainLotQuality`) through
  observation views; drydown preview (`observe.ts:1015`).
- **Ledger / NAV settlement.** Early/wet loss reduces `harvestedYieldPerAcre`
  → lot value → cash; the 15% elevator rejection and drying/shrink fees that
  would apply to an oilseed are skipped because the lot is in lb (SF-02),
  a caller-independent source-verified bypass.
- **Evidence class.** All source-verified; no runtime probe.

## Notable gaps

- **SF-02 (High):** unit-gated elevator rules make the oilseed 15% severe
  gate and the drying/shrink economics inapplicable to sunflower.
- **SF-05 (High):** the catalog's 28–32 lb/bu test weight never reaches the
  lot; grading uses a 54/56 lb/bu corn-style band.
- `lodgingLossFactor` is a published helper with no production caller; it is
  recorded, not counted as a live loop.
