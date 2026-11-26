# Stage 8 — Harvest timing: right, too early, too late

**Verdict: Partially functional.** Field moisture, coupled loss, drydown, shatter/lodging and the severe-moisture rejection are live and published. The sprout-damage path that defines a wet winter-wheat harvest has no implementation, and the `year_offset=1` Jul 5–20 window has no live scheduling consumer.

Persona/frame: seed `ww-audit-2026`, `standard`, horizon 730 days, runtime not re-probed.

## Evidence matrix

| Claim | Evidence | Class | Gate | Result |
|---|---|---|---|---|
| Harvest window Jul 5–20 with `year_offset=1` | `winter_wheat.json:45-58` | source-verified | Exposed | pass (catalog) |
| Typical 18–23%, ideal/safe 12–13.5%, 60 lb/bu, 16% severe gate | `grain-handling.json` winter_wheat row (`:50-72`) | source-verified | Exposed | pass |
| `estimateFieldHarvestMoisturePct` consumed at settlement | `crop-completion.ts#estimateHarvestMoisture:367-379` → `harvest-moisture.ts#estimateFieldHarvestMoisturePct:30` at `:831-837` | source-verified | Effective | pass |
| `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents`, `shatterLossFactor`, `lodgingLossFactor` consumed | `crop-completion.ts:841-872`, `harvest.ts#drydownMoisture`, `#moistureDiscountCents`, `timing-curves.ts#shatterLossFactor:497`, `agronomy.ts` lodging | source-verified | Effective | pass |
| Sprout-damage path consumed at settlement and published | no `sprout` symbol in `src/` outside a contract-text string (`specialty-contracts.ts:654`) | source-verified | Effective + Observable | **fail** (WW-04) |
| Agent can see drydown forecast before booking the combine | `observability.ts:348-357` publishes `predictedHarvestMoisture` | source-verified | Observable | pass |
| Day-365 boundary does not reset/discard the mature stand | `phenology.ts:775-781` increments `yearIndex`, keeps `gddAccrued`/`qualityHistory`; `advanceCropStandTick` on `stage === 'failed'` only (`phenology.ts:344`) | source-verified | Settled+durable | pass |
| Early/late window penalties are applied to the lot | `daysDelayed = harvestDelayDays(stand, completedClock)` (`crop-completion.ts:838`) and moisture/shatter losses at `:841-872` | source-verified | Effective | pass |

## Full trace

**Public tool/action + exact schema.** `harvest_field` (field_work, `*`) requires `field_id|fieldId`; optional `headerId`, `cylinderConcaveMm` (0–30), `fanRpm` (400–1500), `groundSpeedKph` (2–12), `rotorSpeedRpm`, `sieveOpeningMm`, `machine_id`, `operator`, `trafficOverride` (`registry.ts#REQUIRED_TOOL_ARGS:277`; `field-work.ts:375-384`). `get_field_status` publishes the drydown forecast. (source-verified)

**Registration/availability predicate.** Single `harvest_field` entry; uniqueness at `registry.ts:432-441`; `providerVisibleTools():520`; no phase lock. The handler refuses an untrafficable field by default and requires a mature stand (work-order gating). (source-verified)

**Handler.** `registry-work-order-harvest.ts#createHarvestWorkOrder`, validated by `scheduler/machine-capability.ts#headerCoversCrop` (`machinery.ts#headerCoversCrop:527`) and `checkMachineConfigure` (`machinery.ts:463`); settled by `crop-completion.ts#applyCropWorkOrderCompletion` harvest branch (`:830-872`). (source-verified)

**Engine mutation.** `estimateHarvestMoisture` (`crop-completion.ts:367`) resolves field/catalog moisture; `moistureCoupledHarvestLossPct` and `shatterLossFactor` reduce `harvestedYieldPerAcre`; `settleCropNutrientsAtHarvest` debits soil at `:873-879`; `harvestToInventory` mints the lot (`harvest.ts:418-464`) and PHI/Fusarium grades are applied at `:880-1107`. (source-verified)

**Scheduler/Night caller.** `scheduler/index.ts#runScheduler` executes the harvest order; Night market-system shrink applies to the resulting lot (`market-system.ts:293-369`); `systems.ts:166-200` composes both. (source-verified)

**Persisted state + invariants.** Lot carries `moisturePct`, `testWeight`, `grade`, `valueCents`, `wetHoldingHours`/`wetHoldingLimitHours`, storage structure; `assertStateInvariants` validates wet-holding clocks and storage IDs (`state/invariants.ts:380-417`). Stand quality history carries `day/yearIndex`, surviving the boundary. (source-verified)

**Observation/alert.** `observability.ts:295-305` publishes moisture-relevant stress; `:348-357` publishes `predictedHarvestMoisture`; `get_storage_risk` publishes `mycotoxinSampleGradeThreshold` and per-lot equilibrium moisture (`observability.ts:150-179`). No sprout-risk readout. (source-verified)

**Ledger/NAV settlement.** Wet lot rejected at sale with `enablingTool: manage_storage, action: dry_batch` (`markets-tool-sell-spot.ts:304-327`); grade discounts and moisture dockage reduce cash; standing crop NAV before harvest uses `growingCropValueCents`. (source-verified)

**Exact source symbols.** `harvest-moisture.ts#estimateFieldHarvestMoisturePct:30`, `#moistureCoupledHarvestLossPct:342`; `harvest.ts#drydownMoisture`, `#moistureDiscountCents:145`, `#harvestToInventory:418`; `timing-curves.ts#shatterLossFactor:497`; `crop-completion.ts#estimateHarvestMoisture:367`, `:831-879`; `observability.ts:348-357`; `catalog/data/grain-handling.json:50`. (source-verified)

**Findings touching this stage.** WW-01 (Critical), WW-04 (High). See `findings-and-fixes.md`.
