# Verification — Corn to soybean rotation seam

All checks below are **source-verified** direct reads of the current repository. No runtime probe was run, so no success path is claimed.

## Symbols verified present and wired

- `engine/field-history.ts#withFieldHistory:17-29` appends and slices to the most recent four seasons; `#cropHistorySequence:65-69` and `#yearsSinceHistoryCrop:73-89` derive the sequence and elapsed years.
- `engine/crop-completion.ts:2427-2440` ordinary harvest writes one history row with the crop id and year index; `:2398-2438` also sets plowRequiredNext where applicable.
- `engine/yield.ts#CONTINUOUS_CORN_YIELD_PENALTY_PCT:318-323` 5/10/15 and `#continuousCornYieldFactor:326-340`, consumed at `:67`.
- `engine/field-history.ts#rotationAcceptance:107-157` uses ROTATION_INTERVAL_YEARS (corn 1, soybean 1) and returns a bounded penalty factor; `#plantingRotationQuality:549-565` feeds planting quality.
- `engine/crop-nutrients.ts#settleCropNutrientsAtHarvest:336` called from crop-completion.ts:1349 and :1667; `#cropNitrogenFixationFraction` used at crop-nutrients.ts:242,352 and spatial-nutrients-spray-health.ts:362.
- `engine/nutrient-demand.ts#cropNitrogenFixationFraction:522-545` suppresses fixation when soil N is abundant, so the soybean credit is state-derived rather than a caller-supplied mint.
- `engine/crop-quality.ts:600-616` preceding soybean gives a x1.02 successor quality factor; `:1386-1407` gives -0.05 weed pressure.
- `engine/state/invariants.ts#assertStateInvariants` and invariants-extra graded-lot/history bounds run at tick end.

## Stale, absent or mis-cited symbols

- No absent symbols: every named helper exists in current source.
- `withFieldHistoryOncePerCropYear` is present but has no live caller (CS-02).
- `rotationAcceptance` never returns a >1 bonus (CS-01).

## Not verified

- No fixed-seed dispatcher run, no Night/tick execution, no live model provider.
- No claim that a ledger/NAV posting succeeds at runtime; only that callers and invariants exist in source.
- `lat check` was not used to validate this audit's claims; `lat.md/` was read but not modified.
