# Findings and fixes — nitrogen-MRTN steward

Seed/ruleset/horizon: not re-probed / single / 365d. Prior IDs historical leads re-derived.

## V29-04R (High, residual of historical V29-04) MRTN tool ≠ builder credited rate
Evidence: tool observe.ts:725/817-883 (band−nitrate only, appliedToBand:false, OM credit 0:875); builder authoritativeCreditedNRecommendation only corn-on-corn+fertilizer-n registry-work-orders:1405-1419, surfaces creditedNRecommendation:1663 only there. Reachability half fixed: fallback keys input-schema-fallbacks:109-114 + hand schema observe:702.
Fix: make get_corn_mrtn_n_rate_band call authoritativeCreditedNRecommendation with {previousCropId, soilNitrateLbNPerAcre (decayed), manureLbNPerAcre (from records:802-816), cover/alfalfa inputs when field history proves them} and publish recommendedLbNPerAcre + credit breakdown; make createFertilizerWorkOrder compute it for every corn/corn_early stand (not only lastCrop=corn+fertilizer-n) and include in result data. Positive: corn-after-soybean field with manure record → tool rate == builder credited rate, both < band midpoint by manure+nitrate (soy embedded not double-subtracted). Negative: unsupported previous crop → UNSUPPORTED, no rate; no field_id → base band with nitrateCredit.available=false.

## V29-01 (High) Fall-N gate caller-opt-in
Evidence: fallNitrogenOrderCheck work-order-planning.ts:392-399 returns null unless caller supplies form/inhibitor/springPrecipMm; createFertilizerWorkOrder:1552-1573 only gates then. Default warm fall application books.
Fix: in fallNitrogenOrderCheck, always assess for fertilizer-n when applicationDay>=274 or soilTempC>=10 (state-derived day/temp already passed at registry-work-orders:1555-56); default form from product (current unknown-form→urea:400-404 is wrong for anhydrous intent — require form arg only to distinguish, default urea assessment still applies wetSpringRetention). Persist retentionFactor whenever assessed. Positive: day 280, soil 15°C, fertilizer-n, no form → FALL_N_GATED or retention<1 persisted, no order. Negative: day 280 soil 5°C inhibitor=true → allowed with retentionFactor in effectData.

## V29-02 (Medium) Split-N omission bypass + persisted retention short-circuit
Evidence: crop-operations:500-505 untagged→efficacy1; fertilizer.ts:37-44 persistedRetentionFactor returns early ignoring split/incorporation.
Fix: untagged nitrogen completion default efficacy 0.67 (single upfront) unless a completed tagged split exists; nitrogenRetentionForApplication return min(persisted, split*incorporation) not persisted alone. Positive: untagged single → soil N = rate×0.67. Negative: two distinct tagged stages → 1.0; fall-retention 0.75 + split 0.67 → 0.5025.

## V29-03 (Medium) Urea incorporation rain hardcoded 0; carryover helper dead
Evidence: crop-operations:508-513 rainMmBeforeIncorporation:0; nutrient-timing ureaIncorporationEfficacyFromHistory:106 and carryoverNitrateCredit:147 have no production callers (grep). Fix: completion calls ureaIncorporationEfficacyFromHistory with field weather history (precipMmBeforeDay) or remove helpers and document. Positive: unincorporated urea + ≥15mm rain → efficacy 0.55 in soil. Negative: incorporated → 1.0.

## V29-05 (Low) Soil-test ID length-based
Evidence: field-work.ts:1054 ST-…-(soilTests.length+1); append-only today (:1192) so unique live, but any future prune/retry reuses IDs. Fix: persisted per-field sequence high-water (like other seams) or include tick+random suffix from seed stream. Positive: two tests same day → distinct IDs after pruning. Negative: repeat same call same day → new ID, cost charged again (documented behavior unchanged).
