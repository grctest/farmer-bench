# 06_missing — Gap audit: harvest, transport, storage & marketing

Companion to `06_harvest_transport_storage_marketing.md`. Same method and
verdict scale as `01_missing_soil_tillage_field_prep.md`.

## Partially supported

- **Specialty specs.** Beet tare/sugar grade and potato grade are wired at
  harvest, but the malting protein window and contract variety/delivery-window
  rejection logic were not found (see `02_missing`). Meeting the beet/potato
  spec is skill; meeting the barley spec is free.
- **Road limits.** `ROAD_RESTRICTED` (frost-law/weight/width,
  `engine/safety.ts:7-30`) exists, but haul-path wiring was not verified —
  the overloaded-truck offense may or may not bite.
- **Storage ritual.** Bin-sweep/rodent/ground-pile preparation is not modeled
  (only outcome math such as `openAirExposureLossBu`, `engine/drying.ts:
  127-155`). Spoilage punishes, but pre-season bin prep cannot prevent it
  distinctively.

## Missing

- **Header compatibility gate.** `IMPLEMENT_INCOMPATIBLE` is defined
  (`core/errors.ts:14,58`) but never raised in any work-order/harvest path;
  activation checks fleet operation capability only
  (`tools/registry-work-order-activation.ts:128-165`); header `crop_scope` is
  catalog validation only (`catalog/equipment.ts:193-200`). Combining corn
  with the grain header (or any wrong-header job) books and runs fine — the
  signature harvest mistake is impossible to commit *as a failure*.
- **Bin-mixing penalty.** No wet-into-dry bin-mixing effect was found — the
  "average it out" offense is free.
- **Combine setup skill.** No cylinder/concave/fan/sieve/ground-speed
  parameters; `harvest.ts` grades on moisture/test-weight only. Rotor-loss and
  cracked-grain dockage from bad settings cannot occur (see also `09_missing`),
  so operator setting skill is unscored and the loss-check ritual has nothing
  to find.
- **Forage quality timing.** No maturity→feed-value linkage for hay/silage cuts
  was verified — cutting late vs. at feed-value maturity may be unscored,
  which would blunt the B6.1 forage advice and inherit into dairy TMR quality
  (file 07).

## Implementation contract (verified gaps only)

Do not reimplement: `sell_spot` already enforces delivery through `enforceDelivery` and elevator lots; `haul_load` already books same-day delivery, charges freight, reports the queue, and moves grain into buyer storage; `settle_elevator` already applies drying/shrink/grade/mycotoxin dockage; moisture/test-weight grading and harvest moisture estimation already exist.

Build this next, in this order:

1. **Header/implement compatibility:** check the bound machine/implement at activation against its `crop_scope` and required power, and raise the existing `IMPLEMENT_INCOMPATIBLE` code instead of only fleet-level capability checks. Test corn header on corn/sorghum/sunflowers, grain header on small grains/canola, and wrong-header attempts.
2. **Bin-mixing penalty:** block or penalise blending lots across moisture bins above a documented spread; record provenance so the elevator dockage path can see it. Test wet-into-dry averaging against segregated storage.
3. **Combine settings:** add bounded combine settings (`cylinderConcave`, `fanSpeed`, `groundSpeedKph`, plus rotor/crop-specific settings) to harvest effect data and convert bad settings into rotor loss and cracked-grain dockage at settlement. Keep moisture/test-weight grading as the floor; do not replace it.
4. **Forage maturity → feed value:** use crop/stand maturity at cut time to set hay/silage feed value through the existing reserve quality path (`feedQualityFromValue`) and dairy TMR quality. Test early vs late cuts with identical tonnage producing different feed value.
5. **Specialty settlement wiring:** route malting-barley harvest through `maltingBarleyQuality` + `maltingBarleySettlementCents` so the published 9–12.5% protein band, moisture/germination checks and feed fallback actually decide the payout. Test in-spec premium, failed-spec feed fallback, and missing-spec rejection of a malting contract claim.
