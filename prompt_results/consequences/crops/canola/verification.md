# Verification — canola

## Evidence identity

Seed `1`, `standard`, observability `full`, livestock `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 year-boundary/rotation), `realism_v1` for crusting/small-seed storage. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, probe or provider.

## Source-derived checks

1. Catalog [committed-artifact]: `canola.json` → 1100 GDD at 5/30 C, plant Mar 15–Apr 15 (opt Apr 1–15), harvest Jul 25–Aug 15, 60 bu/ac, 1,050¢/bu, 5.5 lb/ac seed, 0.65 stand, N ref 80, no legume credit, `fs25_boosted`, flags `pollination_dependent,storage_sensitive`, rotation interval 2; 50 lb/bu, safe 8–10%, severe 13%.
2. Ky [source-verified]: `WATER_STRESS_KY.canola = {overall:0.95, flowering:1.2}` (`src/farmbench/engine/yield.ts:206`).
3. Legume-credit negative [source-verified]: `refinedRotationQualityFactor` grants +2% predecessor credit except canola (`src/farmbench/engine/crop-quality.ts`, documented in `lat.md/crops.md:110`); credit banking is on the legume's termination (`src/farmbench/engine/crop-zones.ts:1505`).
4. Crust alert [source-verified]: `canolaCrustAlertDeadlineRunDay` (`src/farmbench/engine/observe-alerts.ts`), referenced in `lat.md/crops.md:98`.
5. Persistence [source-verified]: no rollover clear of `cropStand`; replant guard `src/farmbench/tools/registry-work-order-planting.ts:793`; unharvested markers only pumpkin/dry bean (`field-history.ts:689`).
6. Contract mode [source-verified]: `canola` absent from `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1042-1064`).

## Replay and year-boundary assertions (to run when authorized)

- Legume predecessor in turn (soybean, alfalfa, cover_mix) → canola: assert no +2% and no N credit; then corn successor: assert both.
- Hived vs unhived same seed: higher realized yield with hives at a real hive cost.
- Day 365 diff: no reset of stand, pressure, lot quality, ledger or NAV.

## Explicit non-re-probed statements

- No dispatcher success is asserted.
- Economic figures are catalog inputs, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
