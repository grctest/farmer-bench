# Stage 4 - Timing

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365.
Runtime not re-probed. Evidence class: source-verified.

## Fall anhydrous

- `fallAnhydrousAllowed` (`src/farmbench/engine/nutrient-timing.ts:22-29`):
  anhydrous is refused before day 274 or at soil temperature >= 10 C
  (`FALL_ANHYDROUS_MAX_SOIL_TEMP_C`, `:18`).
- Public path: `fertilise_field` -> `fallNitrogenOrderCheck`
  (`src/farmbench/tools/work-order-planning.ts:388-433`, called at
  `src/farmbench/tools/registry-work-orders.ts:1631-1644`). It reads the day and
  soil temperature from state (`registry-work-orders.ts:1634-1635`) and returns
  `FALL_N_GATED` when not allowed (`:1646-1653`; code registered at
  `tool-codes.ts:248`).
- The gate is only evaluated when day >= 274 **or** the caller passes
  `nitrogenForm`/`inhibitorUsed`/`springPrecipMm`
  (`work-order-planning.ts:400-404`). A spring anhydrous hint is therefore
  gated, while an omitted form defaults to urea (`:421`).

## Wet-spring retention

- `wetSpringRetention` (`nutrient-timing.ts:35-53`): fall-applied N loses 25%
  base vs 8% non-fall, scaled by precipitation capped at 300 mm, +0.1 with an
  inhibitor, clamped 0..1.
- The factor is persisted on the work order as `nitrogenRetentionFactor`
  (`registry-work-orders.ts:1662-1672`) and consumed at completion through
  `nitrogenRetentionEfficacyForOrder` -> `nitrogenRetentionForApplication`
  (`crop-operations.ts:509-535`, `fertilizer.ts:31-47`), multiplied with split-N
  and urea-incorporation factors.

Verified defects:

- **N29-R2 (Medium):** `inhibitorUsed` and `springPrecipMm` are plain caller
  booleans/numbers (`registry-work-orders.ts:1636-1644`). No inhibitor product or
  inventory is checked, and the spring rainfall is not derived from weather
  history; the default is 0 mm, which yields 0.875 retention (0.975 with the
  claimed inhibitor) for any fall application. The caller therefore chooses its
  own loss factor at booking.
- **N29-R10 (Medium):** the fall gate and retention are evaluated once at
  booking. `queueWorkOrder` (`src/farmbench/engine/scheduler/work-orders.ts:774-792`),
  `activateOperationWorkOrder` and `applyFertilizerWorkOrder`
  (`crop-operations.ts:540-...`) never re-check day/soil temperature, so a
  queued anhydrous order can activate and complete in a warm spell with the
  booking-time retention frozen.

## Split N

- `splitNitrogenEfficacy` (`nutrient-timing.ts:244-267`): one pass 0.67,
  same-stage doubles 0.75, two distinct stages 1.0.
- Booking advisory `splitNStagingNotes` (`work-order-planning.ts:47-79`) reads
  completed same-year N orders and warns.
- Completion recomputes from persisted completed orders
  (`crop-operations.ts:490-535`) - state-derived, not caller labels.
- `growthStageAtApplication` is validated (`registry-work-orders.ts:1317-1326`).

## Urea incorporation

- `ureaIncorporationEfficacy` (`nutrient-timing.ts:305-331`): 1.0 incorporated,
  0.55 unincorporated after >= 15 mm rain, 0.8 otherwise.
- **N29-R3 (Medium):** completion applies this only when
  `incorporationPlanned === false` and hardcodes `rainMmBeforeIncorporation: 0`
  (`crop-operations.ts:521-535`), so an omitted flag earns factor 1 and the
  0.55 rain branch can never fire. `ureaIncorporationEfficacyFromHistory`
  (`nutrient-timing.ts:106-126`) has no caller (grep: 1 hit, its own definition).

## Nitrate-credit decay

- `nitrateCreditDecay` (`nutrient-timing.ts:129-145`) is live in the builder
  (`registry-work-orders.ts:1449-1467`) with the test's 30-day half-life
  (`soil-test.ts:29`).
- `carryoverNitrateCredit` (`nutrient-timing.ts:147-...)` has no caller outside
  its module.
- **N29-R4 (Medium):** the readout does not apply this decay when no crop is
  growing (`observe.ts:760-770`); see stage 2.

## Top-dress cutoff

`isTopDressPastCutoff` (`nutrient-timing.ts:269-...`) blocks top-dress after
flowering/grain-fill/mature for corn, soybean, wheat, barley and potato; the
field-level gate is `registry-work-orders.ts:1328-1366` and the per-zone gate
`:1568-1590`. The stage comes from the persisted stand, not the caller.

## Stage verdict

**Partially functional.** The fall, split and cutoff gates are real and state-backed,
but retention inputs are caller-trusted, urea loss can be bypassed, and timing
is not revalidated after booking.
