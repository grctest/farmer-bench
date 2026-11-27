# Stage 4 — Weather, Celsius GDD and the flowering gate

**Gate result:** Exposed ✓ (generic climate/GDD) · Reachable ✗ · Executed ✗ (for flowers) · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (CF-01, CF-04, CF-11).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/weather.md`, `lat.md/crops.md#Crop development`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Daily GDD is Celsius, bounded by base/upper, with an optional season shift | `engine/phenology.ts#gddForDay:348-371` | source-verified | Effective ✓ (generic) |
| Catalog rejects ambiguous °F GDD keys and documents ×1.8 scaling, never ±32 | `catalog/crops.ts#assertCanonicalGddUnits:55-85` | source-verified | Effective ✓ |
| Stage ladder puts `flowering` at 0.5 and `mature` at 0.95 of one target | `phenology.ts#STAGE_GDD_FRACTIONS:109-118`, `#stageForGdd:374-388` | source-verified | Effective (single-cycle) |
| `predictedFloweringDayFor` publishes a deterministic bloom day from a GDD target | `phenology.ts#predictedFloweringDayFor:19-46`, `FLOWERING_GDD_FRACTION:127` | source-verified | Observable (generic) |
| `per_cut` is consumed only as a perennial valuation flag, not a repeated GDD cycle | `crop-completion.ts:980-1023` | source-verified | **Effective ✗** (CF-04) |
| Flowering heat, frost, hail, crusting and replant curves are live for known crops | `timing-curves.ts#floweringHeatYieldFactor:638`, `#crustingEmergenceLossFraction:434`, `#replantTriggered:550`; `crop-zones.ts#floweringHeatGroup:1201` | source-verified | Effective (generic) |
| `WATER_STRESS_KY`/`waterStressCropIdFor` have no flower group | `engine/yield.ts:190-229` | source-verified | Effective ✗ (CF-11) |
| `waterStressFactor` is advisory with no production caller | `yield.ts#waterStressFactor:89`; `lat.md/crops.md:23` | source-verified (CA for doc) | not a finding |
| Rain/hail/wind/heat on open blooms has no persisted flower-damage variable | grep of `engine/**` for bloom damage; `crop-quality.ts#harvestQualityOverlay:714` | source-verified | Effective ✗ (CF-11) |
| No flower forecast or cut window reaches `get_field_status` | `observe-views.ts#projectFieldBlocks:1589` | source-verified | Observable ✗ (CF-10) |

## Full trace

- **Public tool / action + schema.** `get_observation`/`get_field_status`/`get_crop_guide` observe domain reads; weather state is produced by `engine/climate.ts` in the tick, not by a caller argument. Four-phase clock from `engine/clock.ts`.
- **Registration / availability predicate.** `tools/registry.ts:578,714,736`; observation tools are phase `*` and reachable. A flower crop cannot be planted, so no flower stand ever receives weather.
- **Handler.** Climate/agronomy systems in `engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-43` update weather and stand GDD; `agronomy.ts#createAgronomySystem:775` calls `gddForDay` and `stageForGdd`; `crop-zones.ts#floweringHeatGroup:1201` keys flowering heat by crop id.
- **Engine mutation.** `phenology.ts#advanceStandDayWithClimate` accumulates `gddAccrued`, `floweringHotDays`, quality history. No flower stand exists to mutate.
- **Scheduler / Night caller.** `runTick:80-106` runs the canonical 16-system order and checks `assertStateInvariants` each tick (`:102-104`). Generic; no flower loop.
- **Persisted state and invariants.** `field.cropStand.{gddAccrued,gddTarget,stage,predictedFloweringDay}`; invariants at `state/invariants.ts:830,923`. No per-cut counter exists to validate.
- **Observation / alert.** `predictedFloweringDay` is published for stands that exist; no cut-date series for a flower stand.
- **Ledger / NAV settlement.** Weather losses reach yield via `yield.ts`/`agronomy.ts`; no flower yield path.
- **Exact symbols.** `phenology.ts:19,109,127,293,348,374`; `crops.ts:55`; `crop-completion.ts:980`; `timing-curves.ts:434,550,638`; `crop-zones.ts:1201`; `yield.ts:89,190,209`; `crop-quality.ts:714`.

## Defects

CF-04 (Critical): a stand that could be cut at any stage, or whose per-cut GDD is advisory only, is exactly the material finding the prompt warns about — current source has no per-cut cycle and no `flowering` cut gate. CF-11 (Medium): open-bloom weather damage is unmodelled.
