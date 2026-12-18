# Stage 4 — Tending

**Status: Partially functional.** Fertilizer and irrigation reach zone soils through the D/E
commit path and the amendment status read is honest about what it returns. But the free
`scout_field` cannot run on a zoned stand, the spray threshold/resistance gate is silently skipped
when no whole-field stand exists (F22-16), and amendment uptake/water/N benefits never reach zone
stands (F22-02/F22-04).

**Audit header** — Seed `1` (no run executed); ruleset `realism_v1` (1 m grid, 2 zones on F-001);
opening `buildStartingState` (F-001 40 ac, $100,000 cash, sprayer in fleet, no water right, no
crop-protection stock); horizon 365 days / 1,460 ticks. Evidence: **source-verified** only.

## Persona path

Scout the cash crop, spray only when pressure justifies it, top-dress/fertilise in split passes,
irrigate if a water right exists, and read amendment status. `graze_cover_crop` is out of scope for
this no-livestock persona and is not required; the opening's layer herd makes it visible but a
layer is not in `RUMINANT_SPECIES` and the call returns `UNSUPPORTED_SPECIES`.

## Evidence matrix

| Gate field | Public tool/action and exact schema | Registration & availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Scouting (free) | `scout_field`; `fieldId`/`field_id`, optional `zoneId`/`zone_id` | `fieldWorkToolEntries` order 17.5, phase `*` | Inline invoke (lines 705–737) | No state mutation (advice only) | None | Reads `field.cropStand`, zones, scouting/resistance state | Weed ladder, resistance advice, pest pressure; `NO_CROP` when no whole-field stand | None | `field-work.ts#scout_field` (order 17.5); `field-work-resistance.ts#sprayThresholdBlock` (line 124) | source-verified |
| Scouting (paid) | `scout_field_visit`; `fieldId`/`field`/`field_id`, `focus` ∈ pest/weed/nutrient/moisture/stand | `infoEconomyToolEntries` order 81, phase `*` | Inline invoke | Pays cash + owner hours; appends to `info.scoutingHistory`/`field.scoutingHistory` | None | `ScoutingObservationState` records | Noisy record, sensor/subscription multipliers | Cash debit | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` | source-verified |
| Spray | `spray_field`; `field_id|fieldId`, `product_id|productId`, `rate_l_ac|rateLPerAc`, many optional setup/label args | `fieldWorkToolEntries` order 15, `M/A/E` | Inline → drift/threshold/label checks → `createSprayWorkOrder` | Creates `spray` work order; at zone commit consumes product, writes zone spray + grid deposit, PHI stamp | Scheduler; zone commit `consumeSpray` | Work order + zone `pesticidePhiUntil*`, application log | Label warnings, `ignoredArgs`, PHI/REI/plant-back/buffer refusals | Product inventory consumed, no cash at booking | `field-work.ts#fieldWorkToolEntries` (order 15); `registry-work-orders.ts#createSprayWorkOrder`; `field-work-resistance.ts#sprayThresholdBlock` | source-verified |
| Fertilise | `fertilise_field`; `field_id`, `product_id`, `rate_lb_ac`, optional stage/incorporation/zone scope | `fieldWorkToolEntries` order 16, `M/A/E` | `createFertilizerWorkOrder` | Creates `fertilize` work order; zone commit applies product to zone soil | Scheduler; `applyZoneDECommit` case `fertilize` | Work order + `fertilize_soil` effect; nutrient records | Rate ceiling, timing, split-N, expiry refusals | Inventory consumed; expense posted | `registry-work-orders.ts#createFertilizerWorkOrder`; `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` | source-verified |
| Irrigate | `irrigate_field`; `field_id`, `mm`/`depthMm`, optional zone scope | `fieldWorkToolEntries` order 15.1, `M/A/E`; gated on water right/well capacity | `createIrrigateWorkOrder` → `assertIrrigationOrderGates` | Creates `irrigate` work order; zone commit adds mm to `zoneSoils[z].waterMm` | Scheduler; `applyZoneDECommit` case `irrigate_run` | Work order + `irrigate_field` effect; zone water; electricity expense | Window advice, pump/right refusals | Electricity expense | `registry-work-orders.ts#createIrrigateWorkOrder`; `field-work-irrigation-gates.ts#assertIrrigationOrderGates`; `crop-zone-commit.ts#applyZoneDECommit` | source-verified |
| Amendment status | `get_amendment_status`; `fieldId` | `soilAmendmentToolEntries` order 24.96, phase `*`, read-only | Inline invoke | Read-only | None | Reads `field.amendments` | Records, `uptakeFactor`, `waterFactor`, `nitrogenCreditKgHa`, `ignoredArgs` | None | `soilAmendmentToolEntries` (order 24.96); `soil-amendments.ts#amendmentUptakeFactor`, `#amendmentWaterFactor`, `#amendmentNitrogenCredit` (line 509) | source-verified |
| Slow N | n/a | n/a | n/a | `amendmentNitrogenCreditPerTick` amortises credit over `durationDays×4` ticks in-window and applies to `field.soil` | Agronomy tick (line 1419) | No separate persisted credit; derived | Not shown per tick by status | Soil N increase on `field.soil` | `src/farmbench/engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick`; `agronomy.ts` line 1419 | source-verified |

## Gate-by-gate assessment

**Exposed.** All five persona tools registered once, provider-visible, phase-legal in `M/A/E`
or `*`. `graze_cover_crop` is `available` only while `state.livestock.length > 0`; the opening
layer herd makes it visible but `UNSUPPORTED_SPECIES` on call.

**Reachable.** `scout_field` is usable only when `field.cropStand` exists — on F-001 the stand
lives in zones, so it returns `NO_CROP` (F22-16); `scout_field_visit` is the working alternative.
`spray_field` needs crop-protection stock and a runnable sprayer; the owner is exempt from the
applicator check. `fertilise_field` needs fertilizer inventory. `irrigate_field` needs a water
right (opening has none — buy one first). `get_amendment_status` needs only a field.

**Executed.** `scout_field` reads the whole-field stand and mutates nothing. `spray_field` runs
drift, threshold, label-rate, duplicate and certification checks before booking. `fertilise_field`
enforces rate ceiling, timing and expiry. `irrigate_field` validates zone scope, rights, well
capacity and setbacks. `get_amendment_status` returns records plus the three derived factors.

**Effective.** Spray on zoned fields is weakly effective: the zone commit consumes product, stamps
PHI and writes the grid deposit, but `advanceAllZones` is called with no `quality` input
(`agronomy.ts#createAgronomySystem`, line 2124), so `advanceZoneTick` defaults `pestQuality` and
`managementQuality` to 1 (`crop-zones.ts` lines 800–820) and the zone stand never accumulates the
pressure the spray would reduce (F22-02). `sprayThresholdBlock` returns `null` immediately when
`field.cropStand === undefined` (line 124), so the scouting requirement and the 0.9 resistance
limit are skipped on zoned fields while the same booking on a whole-field stand is refused
(F22-16). Fertilizer and irrigation are effective on zones. Amendment uptake/water benefits are
not effective on zones, and slow N is credited to `field.soil`, not `zoneSoils` (F22-04).

**Observable and recoverable.** `scout_field` returns `NO_CROP` without naming `scout_field_visit`
or a zone id (F22-16). `spray_field` publishes label warnings, `ignoredArgs` and specific codes
(PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED/LABEL_RATE_EXCEEDED/DUPLICATE_SPRAY/DRIFT_RISK/
BELOW_ACTION_THRESHOLD/RESISTANCE_LIMIT). `fertilise_field`/`irrigate_field` refusals name the
failing condition and enabling tool. `get_amendment_status` returns `UNKNOWN_FIELD` for a bad id
and echoes unmodelled status keys in `ignoredArgs`.

**Settled and durable.** Fertilizer inventory consumed/expensed, irrigation posts electricity,
spray consumed at zone commit; amendment records persist on the field and join the daily invariant
scan. None creates a NAV asset. `nitrogenCreditKgHa` in status is the whole-window catalog credit
while agronomy applies `credit/(durationDays×4)` per tick (F22-13).

**Repeatable and economical.** Repeated sprays accrue same-mode resistance at completion even though
the booking gate is skipped on zoned fields; repeated fertiliser passes follow split-N rules;
amendments repeat to the six-record cap with a 900¢/ac third-record waste penalty. On the opening
field the amendment benefit is economically dead because it never reaches the zoned stand.

## Findings

- **F22-16 (Medium)** `scout_field` unusable on zoned stands; `sprayThresholdBlock` skips
  scouting/resistance gate with no whole-field stand.
- **F22-04 (High)** Amendment uptake/water/N effects do not reach a zoned crop.
- **F22-02 (High)** Zoned advancement has no pest or quality channels.
- **F22-13 (Low)** `get_amendment_status` reports the whole-window N credit, not the per-tick
  amortised credit.
