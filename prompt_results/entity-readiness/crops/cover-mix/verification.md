# Verification — Cover mix (cover_mix)

All checks below are **source-verified** direct reads of the current repository. No runtime probe was run, so no success path is claimed.

## Symbols verified present and wired

- `catalog/schemas.ts:43-61` CROP_IDS includes cover_mix; `:292` catalog requires exactly 17 crops.
- `catalog/data/crops/cover_mix.json:2-85` interseed_allowed true (only crop), 0/25 C 750 C-days, 9/1-10/5 window, rye 70 + crimson clover 16 + radish 7 lb/ac, 0.6 stand fraction, null fs25 rate, null yield ceiling, null base price, 38 lb/ac N credit, 5,000c/ac service credit, spring harvest season.
- `catalog/seed-populations.ts:74-76,127-131` three component rows 18,000/60,000/25,000 seeds/lb and 1-5M band; `:224-260` resolves the blend.
- `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:1330` cover_mix 0; `:600-616` preceding cover_mix gives successor x1.02 quality; `:1386-1407` gives -0.05 weed pressure.
- `engine/soil.ts#coverCropNitrogenCredit:895-900`; `engine/crop-operations.ts:1095-1125` biomass-fraction-driven N credit (38 lb/ac * 1.12085 * fraction) and residue return with `withFieldHistory`.
- `engine/timing-curves.ts:134-141` cover_mix slope optimum 258, 4 C gate; `:920` advisory day-278 deadline.
- `tools/registry/intercropping.ts:22-135` plant_intercrop, graze_cover_crop, terminate_intercrop, get_intercrop_status; termination requires a bound `terminate_cover` work order with a machine.
- `engine/harvest.ts#harvestToInventory:547-555` throws UNSELLABLE_CROP for cover_crop handling or null base price.
- `engine/state/invariants.ts#assertStateInvariants` and invariants-extra graded-lot bounds.

## Stale, absent or mis-cited symbols

- No absent crop id: cover_mix is in all 17 CROP_IDS; its prompt premise is current.
- Prompt's 0 C establishment gate conflicts with the live 4 C seedbed gate (CM-03).
- The 5,000c/ac service credit has a catalog field but no located posting caller (CM-01).

## Not verified

- No fixed-seed dispatcher run, no Night/tick execution, no live model provider.
- No claim that a ledger/NAV posting succeeds at runtime; only that callers and invariants exist in source.
- `lat check` was not used to validate this audit's claims; `lat.md/` was read but not modified.
