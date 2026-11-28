# Stage 7 — Settlement diff

**Question:** does that changed decision land in cash, NAV or a different lot, yielding measurable ROI rather than net cost?

## What works

- Purchase tools debit real cash and sensor residual value is capped at or below catalog cost (`src/farmbench/engine/info-sensors.ts#sensorResidualCents`, `lat.md/information-programs.md#Sensors and subscriptions`), so purchases do not mint NAV. **[source-verified]**

## What is broken / missing

- Without an executed A/B, no cash/NAV/lot delta is demonstrated. The committed `docs/reference/scripted-year-baseline.json` is a scripted-driver reproducibility artifact, not a paid-information A/B, so it cannot evidence ROI for this lens. **[committed-artifact]**
- Since the trial result never reaches a decision (F1), the trial fee (`5,000¢ + 40¢/acre/replicate`, `lat.md/precision-agronomy.md#Strip trials`) is pure cost on the current live path. **[source-verified]**

## How to fix

- Implement the Stage 6 A/B probe and assert a positive or at least non-negative `NAV(paid) − NAV(baseline)` once a decision consumer exists; publish the diff as a committed artifact.
