# Verification — sugar beet

## Fixed evidence setup
seed `1` (repeats 2, 3); ruleset `standard`; opening scenario "standard diversified farm"; observability `full`; livestock detail `herd`; perturbation `baseline`; difficulty `standard`; stance `pragmatist`; horizon `365` days (`730` for rotation/year-boundary). `realism_v1` for zone/frost seams.

## Runtime status
**Not re-probed.** No dispatcher probe, tests, lint, typecheck, `lat check`, full checks or live providers were run. All behavioral claims are source-derived.

## Queries / reads used
- Catalog: `src/farmbench/catalog/data/crops/sugar_beet.json`.
- `grep "sugar_beet|sugarBeet|SUGAR_BEET"` across `src/farmbench`.
- Read `timing-curves.ts` (109–117, 390–449, 560–579, 950–1139).
- Read `crop-quality.ts` (240–369, 370–568, 1500–1659).
- Read `crop-completion-harvest.ts` (1100–1229).
- Read `markets.ts` (335–364), `market-sale-paths.ts` (635–674).
- Read `storage.ts` (140–229, 1730–1862, 2380–2499, 2600–2744).
- Read `field-history.ts` (685–814), `specialty-contracts.ts` (200–319).

## Verified
- Planting windows, calibrated late tier, final-planting void, replant trigger.
- Lifter scoping and 6% generic-lift tare/breakage.
- Sucrose/tare bands, value factor, clamp-condition multipliers, frost exposure, clamp regrade, cumulative-loss cap.
- Holding-window status and alerts, paid `protect_clamp` and its cost.
- Contract-discounted set and 0.8 fallback.
- Plow-obligation marker; unharvested-marker gap.

## Could not verify
- Full dispatcher success of each public call (no probe authorized).
- Single-authority behaviour of a value factor above 1 at final cash (SB-03).
- Feed-diversion settlement for a frozen lot (P3) beyond the inventory-consumption helper.

## Evidence-class summary
source-verified: majority. committed-artifact: catalog/lat.md facts. runtime-probed: none. historical: none relied upon.
