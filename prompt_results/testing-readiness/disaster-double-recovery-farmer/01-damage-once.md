# Path 1 - Damage applied once

**Claim under test:** hail, frost and heat factors must reduce yield and quality
once, not once per claim.

## Design docs read

- `lat.md/crops.md#Planting timing and weather losses` (lines 90-102): weather
  losses are graded by `timing-curves.ts#frostKillFactor`,
  `#floweringHeatYieldFactor` and `#shatterLossFactor`; legacy calculators stay
  advisory via `#ADVISORY_LOSS_FACTOR_LABELS`, while settlement uses the live
  ET-deficit, lodging and pollination paths.
- `lat.md/crops.md#Crop development` (line 48): daily quality is a geometric
  product; the kill verdict is shared by whole-field and zoned stands through
  `crop-kill-gates.ts#evaluateCropKillGates`.

## Source evidence

- The hail factor is computed once per field tick in
  `src/farmbench/engine/agronomy.ts#createAgronomySystem` (`agronomy.ts:1769-1813`)
  and folded into `physicalQuality` (`agronomy.ts:1814-1853`), which is passed to
  `advanceFieldCrop` (`agronomy.ts:1996-2056`).
- Frost and flowering heat are graded by
  `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`
  (`crop-kill-gates.ts:140-269`), then fed into the same tick quality inputs
  (`agronomy.ts:2020-2032`).
- `src/farmbench/engine/phenology.ts#advanceCropStandTick`
  (`phenology.ts:700-820`) accumulates per-tick samples, closes one daily
  quality record at Night and derives `cumulativeQuality`
  (`phenology.ts:816`). Harvest shatter is priced once in
  `src/farmbench/engine/crop-completion-harvest.ts` (line 378).
- Claims never touch crop state:
  - `src/farmbench/tools/registry/insurance.ts` `report_crop_loss` writes policy
    claim fields and a notice only (`insurance-engine.ts#reportCropLossNotice`,
    `insurance-engine.ts:1067-1114`).
  - `src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries`
    `claim_disaster_aid` returns `ledger`, `programsState` and `scheduled`
    changes only (`disaster-aid.ts:257-331`).
  - `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`
    writes policies, notices, ledger and finance only
    (`insurance-night.ts:389-445`).

## Observed state changes

- Weather damage: `CropStand` quality history, `cumulativeQuality`,
  `biologicalYieldPerAcre`, stage/`deathCause`.
- Claims: `InsurancePolicy` claim/settlement fields, notices, `programsState`
  funds/applications, scheduled grant receipts and ledger postings.
- No claim path re-runs `hailDamageFactor`, `frostKillFactor` or
  `floweringHeatYieldFactor`.

## Rejection codes

`ALREADY_FILED` for a second crop-loss notice in the same year; readiness
reasons `no_claim`, `late_notice`, `missing_documents`, `adjuster_hold`; aid
codes `NO_FILING`, `UNLINKED_EVENT`, `LATE_NOTICE`, `MISSING_DOCUMENT`,
`UNVERIFIED_DOCUMENT`, `INVALID_LOSS`, `INVALID_ACRES`, `RECOVERY_CAP_EXCEEDED`,
`FUNDS_EXHAUSTED`.

## Score effect

One physical loss lowers stand quality/yield (one NAV effect). An indemnity is
a cash offset for that loss, not a second application of damage.

## Verdict

**PASS** (source-verified). Runtime not re-probed for a paired harvest
comparison.

## Open cross-check (not confirmed)

On grid-enabled runs (the opening field has `zones: 2` and `gridRef`), hail is
also accumulated in the grid quality channel
(`src/farmbench/engine/spatial/grid-tick.ts:1156-1158`) and
`gridQualityFactorFor` multiplies `cumulativeQuality` and
`biologicalYieldPerAcre` again at harvest
(`src/farmbench/engine/crop-completion-harvest.ts:658-674`), while the
whole-field product already contains the hail factor. This may be an intended
spatial refinement or a double application; it is recorded as Info I2 in
[findings-and-fixes.md](findings-and-fixes.md) because it needs owner
confirmation and was not settled by a paired harvest probe.
