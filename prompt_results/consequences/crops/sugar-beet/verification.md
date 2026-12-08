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

## Enhancement pass

Re-verified in current source (read/grep only, no bun/harness/provider/lat CLI, no dispatcher probe):

- `field-history.ts:694-698`, `:711-722`, `:750-782`, `:788-792` - unharvested markers are pumpkin/dry_bean; sugar beet has only a plow-obligation marker; `withPlantingHistoryQuality` (`:669`) has no caller.
- `tools/registry/storage.ts:150`, `:173-179`, `:1810-1818`, `:1856-1858` - `protect_clamp` cost, wrong `enablingTool`, and the real dispatch owner.
- `crop-quality.ts:266-273`, `:297-309`, `:1540-1577`; `crop-completion-harvest.ts:1254-1266`, `:1356-1360`; `market-sale-paths.ts:413`, `:646-647`, `:682-690`; `markets.ts:802-803` - value factor is applied once at harvest and bounded at Night; sale caps at the grade-adjusted quote; the `stateDerivedValueFactor` branch reads a lot field no writer persists.
- `registry-work-order-harvest.ts:260-265`; `scheduler/index.ts:1055-1091`; `crop-zone-commit.ts:488-500`; `crop-zones.ts:991-1092`; `scenario.ts:724-745`; `run-config.ts:89-93` - zoned harvest is the default and bypasses the whole-field lift settlement (NEW-01).

Resolved by this pass: SB-03's "single authority above 1" question (answer: capped at the
grade-adjusted quote; the above-1 branch is dormant). Still not verifiable from source: dispatcher
success of public calls, the feed-diversion settlement for a frozen lot. Evidence classes for this
pass: source-verified; runtime-probed none; historical none.

