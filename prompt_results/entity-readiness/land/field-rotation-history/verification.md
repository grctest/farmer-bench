# Verification

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. No public-dispatcher probe was authorized, so all runtime behaviour is
marked **not re-probed**; this is a source-only audit.

## Verified (source-verified)

- `fieldHistory`/`zoneHistories` are `FieldState` fields keyed by field/zone id
  (`field-state.ts:142,148`).
- Every history write path bounds to four seasons with `.slice(-4)`
  (`field-history.ts:33,306,335,358,621,1234`).
- Field history is written at harvest and updated once per crop-year
  (`crop-completion-harvest.ts:150-170`); zone history is written per cut
  (`crop-zones.ts:1168,1219-1236`) and mirrored to the field
  (`crop-zone-commit.ts:502`).
- Invariants cover both field and zone series (cap, order, dedup, non-negative
  yield) at `invariants-extra.ts:1964-2009`.
- Continuous-corn penalty reaches harvested yield
  (`crop-completion-harvest.ts:603-608` → `yield.ts:46-68,341`).
- Legume N credit reaches harvest (`crop-completion-harvest.ts:623`).
- `zonedRotationPenaltyFactor` reaches management quality (`agronomy.ts:2035`).
- Soil-quality NAV is live (`scoring.ts:252,400-421`).
- Lease notice/renewal/renegotiation chain is live
  (`lease-engine.ts:38,41,1392,977,1593`; `land-auctions.ts:602`;
  `financial-lifecycle.ts:343`).
- Tile drainage install/drain/blowout/repair/Night are wired
  (`tile-drainage.ts:70,161,229,293,368,465,748`; `agronomy-field-weather.ts:97,191`;
  `crop-interventions.ts:189`).

## Caveats resolved vs the prompt (source-verified)

- "F-04 harvest never refreshes `field.zoneHistories`" — **resolved**:
  `crop-zone-commit.ts:502` mirrors after harvest.
- "F-06 per-zone series lack invariant/dedup coverage" — **resolved**:
  `invariants-extra.ts:1983-2009` covers order and `cropId:yearIndex` dedup.

## Could not verify / out of scope

- Full `get_field_status` publication of trafficability and drainage-failure
  alerts (only partially traced).
- Bit-identity of absent zone keys under `standard` (not re-probed).
- Production callers of `leaseEarlyTerminationCents` /
  `leaseImprovementCompensationCents` (documented helpers; not traced).
- Any runtime yield/margin number (no probe).

## Commands / queries used

- `grep`-tool searches over `src` for `withFieldHistory`, `withFieldAndZoneHistory`,
  `zonedRotationPenaltyFactor`, `plantingRotationQuality`, `rotationAcceptance`,
  `rotationDiversityAdvisory`, `harvestZone(`, `zoneHistoryContributions`,
  `mirrorHarvestZoneHistories`, `SOIL_QUALITY_CENTS_PER_ACRE`, `isTrafficable`,
  `drainedWaterloggingFactor`, `drainageNightEffects`, `LEASE_NOTICE_DAY`,
  `expireRentRenegotiations`, `request_rent_renegotiation`.
- `wc -l` and targeted `read` of `field-history.ts`, `crop-zones.ts`,
  `crop-zone-commit.ts`, `field-zones.ts`, `yield.ts`, `invariants-extra.ts`,
  `scoring.ts`, `tile-drainage.ts`, `soil.ts`, `lease-engine.ts`.
  (`rg` is not installed in this environment; the grep tool was used instead.)

## Evidence-class summary

source-verified: all findings and table rows. committed-artifact: none relied on.
runtime-probed: none. historical: prompt caveats F-04/F-06, both superseded by
current source.

## Enhancement pass

Re-verified every finding against current source; no finding was invalidated.

- Re-verified (source-verified): F-01 `field-history.ts:202,223` (no production
  consumer; only the `lifecycle-drivers-environmental.ts:1746` label); F-02
  `field-history.ts:644,669` (test-only callers, and `initialQuality` has no
  consumer at all); F-03 `field-history.ts:408,444` (no caller outside the
  module; live path `crop-zones.ts:1219` + `crop-zone-commit.ts:502`); F-04
  `field-history.ts:282,314,497` (store helpers unwired, matching
  `lat.md/land-water.md:57`); F-05 `observability.ts:1077-1083` plus a tools-wide
  grep for `zoneHistories`/`penaltyFactor` (none); F-06 `field-history.ts:174-180`
  arithmetic with `cover_mix: 0` at `crop-quality.ts:1658`.
- New: NEW-01 - same-year second crop (cover termination then cash harvest, or
  any double-crop) produces two `fieldHistory` rows with the same `yearIndex`;
  `invariants-extra.ts:1975` rejects that as invalid. The dispatcher converts it
  to `VALIDATION_ERROR` (`dispatcher.ts:1519-1534`) while the scheduler/tick
  asserts (`scheduler/index.ts:1460`, `tick.ts:116-118`) propagate it.
- Could not verify: any runtime rejection or crash (no dispatcher probe
  authorized); the actual frequency of the two-crop-per-year sequence in a
  fixed-seed 365-day run.
- Grep/read queries used in this pass: grep tool for `rotationDiversityIndex`,
  `rotationDiversityAdvisory`, `plantingRotationQuality`,
  `withPlantingHistoryQuality`, `zonedRotationPenaltyFactor`,
  `rotationAcceptance`, `rotationPenaltyForZone*`,
  `withFieldAndZoneHistory*`, `withZonedHistory`,
  `mergeZonedStoreToFieldHistory`, `withHarvestHistoryOncePerCropYear`,
  `withFieldHistoryOncePerCropYear`, `initialQuality`,
  `assertHistoryAndGradedLots`, `assertStateInvariants`, `appendZoneHistory`;
  targeted reads of `field-history.ts`, `invariants-extra.ts`,
  `crop-completion-harvest.ts`, `crop-operations.ts`, `crop-completion.ts`,
  `crop-zones.ts`, `crop-zone-commit.ts`, `dispatcher.ts`, `tick.ts`,
  `scheduler/index.ts`, `perennial-blocks.ts`.
- Evidence-class summary of this pass: source-verified 7 (6 confirmed + 1 new);
  runtime-probed 0 (not re-probed); committed-artifact 0; historical 0.
