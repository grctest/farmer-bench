# Findings and fixes — corn early hybrid (`corn_early`)

## F-CE-01 — Medium: IP approved-SKU alias leaves the off-type gate as the only hybrid defence (still open)

Finding: `src/farmbench/engine/specialty-contracts.ts#isApprovedSeedSku` normalizes `seed-corn_early`
to `seed-corn`, so the hybrid satisfies the `ip_corn` approved-SKU obligation. The 2% off-type gate
(`#offTypeToleranceMet`, `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`) and
document requirements are the remaining defences; their combined behavior on a hybrid lot is
source-verified but not runtime-probed, so a premium mint cannot be excluded from source alone.
Evidence class: source-verified (combined behavior unverified).
Fix: stamp `varietyId` on the lot at harvest and fail `specialtyIdentityGates` for `ip_corn` when a
`corn_early` variety is present unless the filed off-type sample is inside tolerance, with an explicit
`IDENTITY_GATES_FAILED` reason and alert.
Positive regression: approved non-hybrid SKU with passing sample settles the full IP premium once.
Negative regression: `corn_early_95rm` lot with an above-2% off-type sample settles at
commodity/feed value via `identityPreservedSettlementCents` with no premium cash.

## F-CE-02 — Medium: frost-escape economics require external counterfactual data (still open)

Finding: the 1,250-GDD maturity, Sep 5–Oct 15 harvest, 195 bu/ac ceiling, 0.55 disease resistance
(`varieties.ts#corn_early_95rm`), and 9408c/ac seed are committed facts, but whether the escape pays
is not derivable from source; the reference year is unprofitable and calibration is external.
Evidence class: committed-artifact.
Fix: add a fixed-seed `realism_v1` frost-pocket counterfactual comparing `corn` vs `corn_early` after
the same frost; publish the delta provisionally tagged.
Positive regression: an Apr-15 hybrid planting that escapes a frost `corn` does not escape shows a
persisted margin delta for identical spend.
Negative regression: a May-25 hybrid planting forfeiting the escape shows no advantage and pays the
late-tier penalty on its own curve.

## Resolved since prior audit

- Prior F-CE-01 (calibrated settlement collapsed the hybrid window) — RESOLVED by
  `src/farmbench/engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.corn_early` (optimal DOY
  105–125, late tiers from day 126) and `src/farmbench/engine/timing-curves.ts#calibratedPlantingCropForCrop`
  returning `'corn_early'`.
- Prior F-CE-02 (paid drying could not clear a hybrid wet-holding clock) — RESOLVED by
  `src/farmbench/engine/drying.ts#grainHandlingCropIdFor` (`corn_early→corn`), used by both
  `src/farmbench/engine/drying.ts#clearWetClockIfDry` and `#effectiveGradeForLot`.
- Prior F-CE-04 (economics external) — carried forward as F-CE-02 above (unchanged).
Resolved 2, still open 2.

## Verified as current (not findings)

Live, not gaps: `src/farmbench/catalog/seed-populations.ts#SEED_BUSHEL_CROP` (`corn_early→corn`),
`#seedPopulationForCrop`, `src/farmbench/engine/drying.ts#grainHandlingCropIdFor`,
`src/farmbench/engine/yield.ts#WATER_STRESS_KY` (`corn_early→corn` Ky alias),
`src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`,
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
`src/farmbench/engine/elevator.ts#buildSettlementTicket`,
`src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`,
`src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`,
`src/farmbench/engine/state/invariants.ts#assertStateInvariants`,
`src/farmbench/runner/dispatcher.ts#invokeTool` idempotency. Hybrid SKU row
(`corn_early_95rm`: 0.55 resistance, 0.96 yield factor, 9408c/ac) is a committed estimate.
