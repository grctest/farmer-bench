# Findings and fixes - lacewing

## BEN-W1 - No paired pest/yield proof (High for evidence)

- Fix: unit test with two identical stands (soybean + corn), release on one, assert the treated pest quality is higher for both targeted guilds and the control is unchanged.
- Regression: positive - both targets suppressed; negative - a non-host crop refuses the release.

## BEN-W2 - Year-boundary window clamp (Low)

- Evidence: `isActiveBeneficialRelease` requires the same `yearIndex` (source-verified), so a late-year release expires early.
- Fix: use `absoluteRunDay` for the 35-day window.
- Regression: positive - a day-350 release survives to day 19 next year; negative - a prior-year record is still inactive.

## BEN-W3 - Release view reports only the first target (Low)

- Evidence: `activeBeneficialReleaseView` publishes one target while `lacewing` targets two pests (source-verified).
- Fix: publish every target and its per-guild suppression.
- Regression: positive - both guilds appear for lacewing; negative - lady_beetle still shows one.

## BEN-W4 - Per-acre band vs per-each lot price (Low)

- Same unit mismatch as lady beetle; fix in `releaseBeneficials` by publishing one basis.
