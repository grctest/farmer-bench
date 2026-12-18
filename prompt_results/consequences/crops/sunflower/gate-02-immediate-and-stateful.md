# Gate 2 — Immediate and stateful (sunflower)

Run identity: seed `1`, ruleset `standard`, opening `baseline`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon.

Required proof: *the first effect changes persisted stand, pollination, field/pest, work-order or lot state in pounds.*

**Verdict: PASS (source-verified).** Each trigger writes a persisted field, stand, work-order or lot value before any later settlement reads it.

| Trace field | Record |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `store_grain`, `manage_storage`, `manage_bees`, `install_wildlife_control` (schemas in `tool-catalog.md` and each registry file). |
| Registration and availability predicate | `tools/registry.ts#TOOL_REGISTRY`; crop verbs `M/A/E` or `*`; bee and wildlife tools gated by their domains. |
| Handler | `registry-work-order-planting.ts#createPlantingWorkOrder`, `registry-work-order-harvest.ts#createHarvestWorkOrder`, `registry/field-work.ts#fieldWorkToolEntries`, `registry/storage.ts#storageToolEntries`. |
| Engine mutation | Planting: `crop-completion.ts#applyPlantCompletion` → `phenology.ts#createCropStand` with `yieldUnit: 'lb'`, `populationFactor`, `plantingFitness`, `seedQuality`, `yieldPotentialPerAcre`. Harvest: `crop-completion-harvest.ts#applyHarvestCompletion` mints the graded `lb` lot. Night: `agronomy.ts` advances `cropStand` and stamps `infectionPressure`/`leafWetnessHours`; `market-system.ts` advances wet-holding and silo heating. |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler`; agronomy and market TickSystems. |
| Persisted state | `cropStand.populationFactor`, `.plantingFitness`, `.stage` (`failed` with `deathCause` on a kill), `.cumulativeQuality` (≤0.02 on failure), `.qualityHistory[].pollinationFactor`, `.infectionPressure`, `.leafWetnessHours`, `.shatterPct`; lot `.unit`, `.quantity`, `.moisturePct`, `.grade`, `.birdDamagePct`, `.valueCents`, `.wetHoldingHours`, `.wetHoldingLimitHours`, `.storageQuality`; order `.effectData` (`frostStandFailed`, `failedStandRisk`, `frostQualityRisk`, `seedSettled`). |
| Observation/alert | `crop:head_rot:*`, `crop:bird_damage:*`, `crop:standing_shatter:*`, `crop:infection:*`, `crop:flowering_heat:*`, `NOTICE-WET-LIMIT-*`, `NOTICE-SILO-HEATING-*` (`engine/observe-alerts.ts`, `engine/market-system.ts`). |
| Recovery action | Replant, spray, aerate, net, donate/crush. |
| Buyer/disposal gate | `sell_spot`, `sell_direct`, specialty settlement, `donate`. |
| Ledger/NAV settlement | Seed debit at dispatch (`scheduler/index.ts:1479`), harvest lot into inventory, sale cash/crop_sales, Night storage/heating loss postings, `computeNav`. |
| Exact source symbols | `phenology.ts#createCropStand` (442), `#advanceCropStandTick`, `#advanceStandDayWithClimate` (1212); `crop-kill-gates.ts#evaluateCropKillGates` (140); `agronomy.ts` kill branch (~1915); `crop-zones.ts#withStandTelemetry` (1803); `bees.ts#pollinationFactor` (688); `drying.ts#grainNightShrinkLoss` (726); `storage-logistics.ts#siloHeatingRisk` (1039). |
| Evidence class | source-verified. |

Concrete before/after state (source-derived):

| Trigger | Before | Persisted after |
|---|---|---|
| Plant late (Jun 15) | no stand | stand with `plantingFitness` = timing slope × unharvested carry × herbicide, then × `FINAL_PLANTING_VOID_FACTOR` 0.7 because Jan-DOY 165 is past (`timing-curves.ts:965`, `:1020`, `:1033`) |
| Cold/frost at planting with override | order proposal | `effectData.frostStandFailed` seeded by `plantingFrostStandFails`; completion multiplies population by `(1 - failedStandRisk)` (`crop-completion.ts:946-954`) |
| Frost at flowering | live stand | `stage: 'failed'`, `deathCause: 'frost'`, `cumulativeQuality ≤ 0.02` (`agronomy.ts` kill branch) |
| No hives | stand | each Night record carries `pollinationFactor` = 1 + 0.15·0.5·(2·coverage·forage − 1) = 0.925 at zero coverage; 1.075 at full coverage/forage |
| Wet canopy at flowering | stand | `infectionPressure` and `leafWetnessHours` stamped through `withStandTelemetry` |
| Harvest wet/damaged | mature stand | `lb` lot with `moisturePct`, `grade`, `birdDamagePct`, `valueCents`, `storageQuality` |
| Bin damp seed | lot stored | `wetHoldingHours` accumulates per phase; `wetHoldingLimitHours` from the catalog 24–48 h window; heating loss when >15% moisture, >15 °C, >12 h |

No trigger is merely prose: each writes a field the next tick, the observation or the sale path reads.
