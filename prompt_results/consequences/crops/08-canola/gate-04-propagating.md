# Gate 4 - Propagating

Verdict: **Functional.** Canola failures reach the next rotation, shared bins and hives through real callers; the legume-credit boundary is correctly one-way.

Audit identity: seed 1, standard ruleset, 365-day horizon (730 for rotation),
full observability, herd livestock detail, baseline perturbation, standard
difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (successor), `store_grain`, `manage_bees` |
| Registration and availability predicate | standard |
| Handler | `crop-completion.ts#applyPlantCompletion`; `storage.ts#store_grain`; `market-system.ts` Night |
| Engine mutation | successor planting fitness and rotation quality; shared bin moisture; colony pool |
| Scheduler/Night caller | `agronomy.ts#createAgronomySystem`; `market-system.ts` |
| Persisted state | `fieldHistory` (four-season bound), `weedSeedbank`, lot `storageQuality`, apiary |
| Observation/alert | rotation hints; weed-seedbank alerts; silo-heating notices |
| Recovery action | longer rotation, bin prep, aeration |
| Buyer/disposal gate | grade gates |
| Ledger/NAV settlement | successor yield/grade; storage loss postings |
| Source symbols | `crop-quality.ts#ROTATION_INTERVAL_YEARS` (canola 2), `#refinedRotationQualityFactor`, `#rotationPathogenPressure`, `#LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS` (`canola`), `#rotationQualityCreditEligibleSuccessor`; `crop-zones.ts#LEGUME_N_CREDIT_LB_AC` (soybean 40, alfalfa 60, cover_mix 30, dry_bean 15 - no canola key); `field-history.ts` rotation summary; `drying.ts#binMixingSpoilageShare`; `bees.ts#effectiveHives` |
| Evidence class | source-verified |

## Verified negative claim (legume credit)

- `LEGUME_N_CREDIT_LB_AC` is keyed by the **preceding** crop and has no canola
  entry; `legumeNCForCrop` returns 0 for canola at both call sites
  (`crop-completion-harvest.ts`, `crop-zone-commit.ts`).
- `refinedRotationQualityFactor` grants the +2% predecessor bonus only when
  `rotationQualityCreditEligibleSuccessor(cropId)`; canola is explicitly
  ineligible (`LEGUME_QUALITY_CREDIT_INELIGIBLE_SUCCESSORS`).
- `field-history.ts` repeats the exclusion for its rotation summary.
- No broad "oilseed" category match was found in either path.

## Propagation paths

1. Canola -> canola within the 2-year interval: consecutive/same-crop penalty and
   `rotationPathogenPressure` (same-crop host when no group entry).
2. Canola -> shared bin: moisture spread and mixing share; wet canola heats mates.
3. Canola -> hives: effective hive pool shared across fields.

No canola host-group spread to another crop was found (unlike sunflower/dry bean
Sclerotinia); that is a documented same-crop-only rotation.
