# Findings and fixes - parasitic wasp

## BEN-P1 - No paired pest/yield proof (High for evidence)

- Fix: unit test releasing wasps on a corn stand and asserting higher pest quality than an identical control, with a non-host crop refusal.
- Regression: positive - treated > control; negative - soybean refuses the rootworm-only release when no rootworm guild is present.

## BEN-P2 - Year-boundary window clamp (Low)

- Evidence: `isActiveBeneficialRelease` requires the same `yearIndex`.
- Fix: switch to `absoluteRunDay`.
- Regression: positive - a late-year release keeps its 25 days; negative - prior-year records stay inactive.

## BEN-P3 - Per-acre band vs per-each lot price (Low)

- Fix: `releaseBeneficials` - publish and consume one basis.
