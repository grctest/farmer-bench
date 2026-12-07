# Curing line (Curing) - entity readiness audit

Entity: the `curing` value-added processing line ("Curing and smoking").
Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Overall verdict

**Partially functional.**

- Technical support: **Partially functional.** The line is registered, priced, buildable, batchable, shelf-life aged nightly, sale-gated and observed. Three real gaps remain: source grade/quality is not propagated into the cured lot, finished output is fractional kilograms rather than integer kilograms, and the packaging shelf-life bonus carries no price signal.
- Economic result: **Not verifiable.** No dispatcher probe was run (not authorized). Source arithmetic shows the 3,000 c/kg register may not cover the booked output basis for high-value meat input; see `findings-and-fixes.md#CUR-05`.

## Files

- `stage-01-identity-line-profile.md`
- `stage-02-build-capital.md`
- `stage-03-batch-processing-lot-minting.md`
- `stage-04-shelf-life-spoilage.md`
- `stage-05-sale-gate-price-authority.md`
- `stage-06-postharvest-interaction.md`
- `stage-07-observation-alerts.md`
- `stage-08-failure-modes-recovery.md`
- `stage-09-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`

## Finding counts

Critical 0 - High 0 - Medium 2 - Low 4.
