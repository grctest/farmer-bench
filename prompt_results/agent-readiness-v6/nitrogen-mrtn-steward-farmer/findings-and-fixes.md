# Findings and fixes - nitrogen-MRTN steward

Ranked Critical / High / Medium / Low, all source-verified against current
`src/farmbench`. Fixed setup: seed 42, ruleset `realism_v1`, opening scenario
`farm-year-1y`, horizon 365 days. Runtime not re-probed (no dispatcher probe
authorized). Prior reports were not used to establish status; their IDs are not
carried forward where current source has moved on.

Counts: Critical 0, High 1, Medium 5, Low 5.

## High

### N29-R1 - Fall-N assessment and the fall-adjusted rate are unreachable; `fallPlan` is an accepted-but-ignored argument

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/nutrient-recommendations.ts:394-413`
  (`fallNitrogenAssessmentFromState`), `:667-678` (`fallAdjustedLbNPerAcre`),
  `:589` (`fallPlan` input); `src/farmbench/tools/input-schema-fallbacks.ts:873-874,1719-1745`
  (`fallPlan`/`fall_plan` schema keys, present in the exported
  `fertilise_field` key table in `input-schema-fallbacks.json`).
- **Why:** no caller constructs a fall plan from state, and neither the MRTN
  readout (`observe.ts:785-792`) nor the fertilizer builder
  (`registry-work-orders.ts:1484-1489`) passes `fallPlan`, so
  `fallAssessment`/`fallAdjustedLbNPerAcre` are always null. The schema
  advertises `fallPlan` but no handler reads it and it is not in
  `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:770-780`), so it is
  silently discarded without an `ignoredArgs` echo. The wet-spring retention
  that does work is the separate booking-time path in stage 4.
- **Fix:** in the readout and `createFertilizerWorkOrder`, build the plan from
  state with `fallNitrogenAssessmentFromState({applicationDay:
  state.clock.day, soilTempC: field.soil.temperatureC, form:
  nitrogenForm ?? 'urea', rateLbNPerAcre: rateValue, inhibitorUsed: ... ,
  springPrecipMm: precipMmBeforeDay(history, state.clock.day, 120)})` and pass
  it as `fallPlan`; or remove the `fallPlan` schema key and document the
  limitation. Prefer the former.
- **Positive regression:** day 280, soil 8 C, 300 mm spring rain - the readout
  returns `fallAdjustedLbNPerAcre > rateLbNPerAcre` and a
  `wet_spring_loss` warning, matching the builder's persisted retention.
- **Negative regression:** a summer application returns `fallAssessment: null`
  and no `fall_n_gated` warning.

## Medium

### N29-R2 - Inhibitor use and spring rainfall are caller-trusted inputs to the persisted N retention factor

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry-work-orders.ts:1631-1672`
  (`inhibitorUsed`, `springPrecipMm` read from input and persisted as
  `nitrogenRetentionFactor`); `src/farmbench/engine/nutrient-timing.ts:35-53,48`
  (inhibitor adds 0.1; wetness scales with precip).
- **Why:** nothing in the path checks that a nitrification inhibitor was
  purchased or is in inventory, and the spring precipitation is not derived
  from weather history. With the default 0 mm the retention for any fall
  application is 0.875 (0.975 with the claimed inhibitor), so the agent chooses
  its own loss factor at booking. This is a small but real economic lever
  (roughly 0.1 of applied fall N per claim).
- **Fix:** require an inhibitor product lot in inventory before honouring
  `inhibitorUsed`, and derive `springPrecipMm` from the run's weather history
  (`precipMmBeforeDay`, `nutrient-timing.ts:65-...`) instead of the caller.
  Echo any caller-supplied value in `ignoredArgs`.
- **Positive regression:** `inhibitorUsed: true` with no inhibitor inventory is
  echoed as ignored and retention stays 0.875; with an inhibitor lot it becomes
  0.975.
- **Negative regression:** a caller `springPrecipMm: 0` during a 300 mm spring
  does not raise retention above the weather-derived value.

### N29-R3 - Urea volatilization loss is bypassed when `incorporation_planned` is omitted, and the rain branch is unreachable

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-operations.ts:521-535`
  (`nitrogenRetentionEfficacyForOrder`: applies urea efficacy only when
  `incorporationPlanned === false`, hardcodes `rainMmBeforeIncorporation: 0`);
  `src/farmbench/engine/nutrient-timing.ts:106-126`
  (`ureaIncorporationEfficacyFromHistory`, no caller), `:305-331`.
- **Why:** an omitted flag yields factor 1 even for surface-applied urea, and
  the 0.55 loss branch after >= 15 mm rain can never fire because rain is
  hardcoded to 0 (only the milder 0.8 branch is reachable).
- **Fix:** treat `undefined` as unincorporated for urea/anhydrous (or require
  the flag), and feed `precipMmBeforeDay` through
  `ureaIncorporationEfficacyFromHistory` at completion.
- **Positive regression:** surface urea, no incorporation, 20 mm rain in the
  prior 7 days → retention factor 0.55.
- **Negative regression:** incorporated urea → factor 1.0 regardless of rain.

### N29-R4 - The nitrate credit differs between the MRTN readout and the fertilizer builder

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/observe.ts:760-770` vs
  `src/farmbench/tools/registry-work-orders.ts:1449-1467`;
  `src/farmbench/engine/soil-test.ts:483-525`.
- **Why:** the readout calls `soilTestNitrateCredit(test, clock,
  field.cropStand !== undefined)` and publishes an undecayed credit when no
  crop is growing, while the builder passes `false` and then always applies
  `nitrateCreditDecay(measuredLbAc, ageDays, 30)`. The `activeGrowingConditions`
  echoed by the readout is field-derived while the builder assumes false, so
  the agent cannot reproduce the builder's final credited rate from the read
  tool - the essence of the prior V29-04 complaint, still present.
- **Fix:** one shared helper, e.g. `decayedNitrateCreditLbAc(test, clock,
  growing)` in `nutrient-recommendations.ts`, called by both with the same
  `growing` argument.
- **Positive regression:** 60-day-old nitrate test, growing corn stand → readout
  `rateLbNPerAcre` equals builder `creditedNRecommendation.rateLbNPerAcre`.
- **Negative regression:** no valid completed test → both report no credit with
  reason `no_valid_completed_nitrate_test`.

### N29-R6 - Cover-crop N credit and cereal-rye immobilization cannot be reached from any tool

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/nutrient-recommendations.ts:507-530`
  (`rotationNitrogenCredits` cover branch), `:237-251`
  (`cerealRyeImmobilizationPenaltyLbAc`), `:583,616-618,653-659` (inputs);
  documented as live in `lat.md/nutrient-herd-detail.md` ("Recommendations").
- **Why:** grep over `src/` finds `coverCropId` and
  `coverTerminationDaysBeforePlanting` only inside this module; neither the
  readout nor the builder passes them. The published cover credit (38 lb/ac)
  and rye penalty (30 lb/ac) therefore never apply, even though the docs
  describe them as part of the guidance.
- **Fix:** derive the preceding cover from persisted `fieldHistory` and pass it
  into the recommendation (both readout and builder), or drop the branches and
  the doc claims.
- **Positive regression:** corn after `cover_mix` returns `coverLbNPerAcre: 38`
  and a rate 38 lb lower than the bare band.
- **Negative regression:** no cover history → `coverLbNPerAcre: 0` and no rye
  penalty.

### N29-R7 - Fall timing is validated only at booking; queued orders are not revalidated

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry-work-orders.ts:1631-1672`
  (gate and retention frozen at booking);
  `src/farmbench/engine/scheduler/work-orders.ts:774-792` (`queueWorkOrder`);
  `src/farmbench/engine/crop-operations.ts:540-...` (completion applies the
  persisted factor without re-checking day/soil temperature).
- **Why:** a capacity-queued anhydrous order can activate and complete days
  later in a warm spell; the booking-time soil temperature and retention are
  never re-evaluated. `FALL_N_GATED` appears only in the booking handler
  (`registry-work-orders.ts:1649`, `tool-codes.ts:248`).
- **Fix:** re-run `fallAnhydrousAllowed` (and recompute retention) when the
  order transitions to active and again at completion, pausing with
  `paused_weather` and an actionable reason when the window has closed.
- **Positive regression:** book on day 274 at 9 C, activate on a 13 C day →
  order pauses with `FALL_N_GATED` and the soil/inventory are untouched.
- **Negative regression:** book and activate on a cold day → completes with the
  same retention as booked.

## Low

### N29-R5 - Soil-test nitrate is booked to soil at Night and also netted from the MRTN rate with no documented no-double-count rule

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/soil-test.ts:527-580`
  (`settleSoilTestNitrateCredits`, called from
  `src/farmbench/engine/strip-trials.ts:332` inside finance Night) vs
  `observe.ts:760-770` / `registry-work-orders.ts:1449-1467` (rate credit).
- **Why:** the same test both raises soil nitrate and lowers the recommended N
  rate. This may be intentional (the nitrate really is in the soil), but unlike
  the soybean embedded credit there is no published rule or reconciliation
  field, so an agent cannot tell whether the two uses are meant to co-exist.
- **Fix:** document the rule in `lat.md/nutrient-herd-detail.md` and expose
  `nitrateCreditSettlement` (already on the record, `soil-test.ts:171`) in the
  MRTN readout so the agent can see what was already banked.
- **Positive regression:** a settled test shows both the settled kg/ha and the
  rate credit, with the rule stated.
- **Negative regression:** an unsettled test shows no settlement field and the
  same rate credit.

### N29-R8 - Published credit-band constants have no consumer, and alfalfa stand quality never reaches the credit

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/nutrient-recommendations.ts:185-189`
  (`SOYBEAN_NITROGEN_CREDIT_BAND`), `:222-226`
  (`ALFALFA_NITROGEN_CREDIT_BANDS`); grep over `src/` finds no consumer outside
  this module. `alfalfaStandQuality` is only read at
  `nutrient-recommendations.ts:622` and is never supplied by a tool.
- **Why:** the docs say the bands hold the published credits, but the applied
  alfalfa credit comes from `ALFALFA_NITROGEN_CREDIT_LB_AC` via the default
  `'unknown'` stand (60 lb/ac); good (120), fair (75) and second-year (30) are
  unreachable from the public surface.
- **Fix:** add `alfalfaStandQuality` (validated enum) to
  `get_corn_mrtn_n_rate_band` and the builder, and read the credit from the
  BANDS table (midpoint) so one source owns it.
- **Positive regression:** `previousCropId: 'alfalfa', alfalfaStandQuality:
  'good'` → 120 lb credit and the correspondingly lower rate.
- **Negative regression:** omitted quality → 60 lb credit (unknown).

### N29-R9 - Dry-bean legume credit is unreachable

- **Evidence class:** source-verified.
- **Where:** `nutrient-recommendations.ts:261-270` (supports `dry_bean`) vs
  `:147-155` (band accepts only corn/soybean/alfalfa) and
  `registry-work-orders.ts:1475-1481` (same three-crop guard);
  `crop-zones.ts:191-196` (`dry_bean: 15`).
- **Why:** the band lookup returns null first, so the dry-bean branch can never
  run, and harvest banks legume credit only for soybean
  (`crop-completion-harvest.ts:623`).
- **Fix:** add a corn-after-dry-bean band (soybean band with the 15 lb credit
  netted) and bank the dry-bean termination credit, or remove the branch and
  document the limitation.
- **Positive regression:** corn after dry bean returns a recommendation with
  `legumeLbNPerAcre: 15`.
- **Negative regression:** unsupported rotations still return `UNSUPPORTED`
  with the published supported list.

### N29-R10 - Lime completion consumes `lime` lots while booking validates the caller's product

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry-work-order-lime.ts:41-59,103-110`
  (booking validates `productId`) vs
  `src/farmbench/engine/crop-operations.ts:716-717`
  (`lot.productId !== 'lime'`).
- **Why:** a different ton-priced soil amendment passes booking against its own
  inventory, then completion consumes lime lots (or throws "exceeded reserved
  inventory"). The pH ceiling is also the lime ceiling regardless of product
  (`registry-work-order-lime.ts:166-173`).
- **Fix:** persist `productId` in the `lime_soil` effect data and consume that
  product's lots at completion; resolve the pH ceiling from the product's
  amendment profile.
- **Positive regression:** order a non-lime amendment → the matching lots are
  consumed and the pH delta uses that product's neutralising value.
- **Negative regression:** lime order → lime lots consumed exactly as today.

### N29-R11 - MRTN readout trusts the caller's previous crop and rejects `corn_early`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/observe.ts:715-734` vs
  `src/farmbench/tools/registry-work-orders.ts:1459-1473`.
- **Why:** the builder derives the rotation from persisted `fieldHistory` and
  maps `corn_early` to `corn`, while the readout uses the raw caller string and
  returns `UNSUPPORTED` for `corn_early`. The two can advise different bands for
  the same field, and the readout can be asked for a rotation the field never
  had.
- **Fix:** when `field_id` is supplied, derive `previousCropId` from
  `field.fieldHistory` (normalizing `corn_early`), and allow an explicit
  override only with an `ignoredArgs`/provenance note.
- **Positive regression:** field whose last crop was `corn_early` → readout
  returns the corn-after-corn band, matching the builder.
- **Negative error regression:** an explicit unknown crop still returns
  `UNSUPPORTED` with the supported list.

## Not findings (checked and refuted)

- `nitrateCreditDecay` is wired in the fertilizer builder
  (`registry-work-orders.ts:1457`) - the older "not wired" claim is refuted.
- The soybean 30-50 credit is not subtracted twice
  (`nutrient-recommendations.ts:647-652`).
- `CORN_MRTN_BANDS` is single-owned and consumed by the band helper
  (`nutrient-recommendations.ts:42,161-162`).
- The MRTN tool is registered and reachable in the observe domain
  (`observe.ts:686`), so the older "unreachable at the dispatcher boundary"
  claim is resolved for registration; the credited-rate parity issue remains as
  N29-R4.
