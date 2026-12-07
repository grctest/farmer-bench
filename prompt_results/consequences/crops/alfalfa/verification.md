# Verification — alfalfa

## Fixed evidence setup
seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`; horizon `365` (`730` for stand-age/year-boundary); `realism_v1` for zone/weather.

## Runtime status
**Not re-probed.** No probe/tests/lint/typecheck/lat CLI/providers.

## Queries / reads used
- `src/farmbench/catalog/data/crops/alfalfa.json` (all).
- `grep alfalfa` across `src/farmbench`.
- Read `engine/forage.ts` (40–219).
- Read `engine/crop-completion.ts` (1040–1069).
- Read `engine/crop-completion-harvest.ts` (540–564, 1372–1401).
- Read `engine/crop-quality.ts` (570–620, 640–675, 1938–1957).
- `grep perennialStandValueCents` → `crop-valuation.ts:75`, `realism/zone-nav.ts:60`.
- Read `engine/intercropping.ts` (1–259).

## Verified
- Establishment factor call at planting.
- Rain-damage derivation, maturity feed factor and harvest stamping.
- Stand-age floor; forage quality grade bands.
- Forage moisture bands from catalog; combustion bound.
- Rotation interval and legume credit; contract-discounted membership.

## Could not verify
- Full dispatcher success (no probe).
- Stand value in scored NAV (A-01).
- Per-outlet parity (A-02).

## Evidence-class summary
source-verified: majority. committed-artifact: catalog/lat.md. runtime-probed: none. historical: none relied on.
