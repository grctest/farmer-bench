# Curing line (Curing) - entity readiness audit

Entity: the `curing` value-added processing line ("Curing and smoking").
Fixed evidence setup: seed 42, current ruleset, opening scenario `standard` (`CANONICAL_OPENING_ID`; "standard diversified farm" is not a defined scenario id), horizon 365 days.

## Overall verdict

**Partially functional -> Partially functional** (unchanged by the enhancement pass; one High finding was added).

- Technical support: **Partially functional.** The line is registered, priced, buildable, batchable, shelf-life aged nightly, sale-gated and observed. Four real gaps remain: source grade/quality is not propagated into the cured lot, finished output is fractional kilograms rather than integer kilograms, the packaging shelf-life bonus carries no price signal, and `sell_direct` caps cured lots at book value instead of the register (NEW-01).
- Economic result: **Not verifiable.** No dispatcher probe was run (not authorized). Source arithmetic shows the 3,000 c/kg register may not cover the booked output basis for high-value meat input; see `findings-and-fixes.md#CUR-05`.

## Enhancement pass

Re-verified every finding against current source (seed 42, `standard` opening, 365-day horizon; runtime not re-probed): **5 confirmed, 1 corrected, 0 invalidated, 2 new** (NEW-01 High direct-outlet book cap, NEW-02 Medium labour-rate unit mismatch). CUR-05 was re-graded Medium -> Low because its 1,610 ¢/kg threshold is not reachable at current catalog meat prices. Details: [findings-and-fixes.md](findings-and-fixes.md#Enhancement pass summary), [verification.md](verification.md#Enhancement pass).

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

Original: Critical 0 - High 0 - Medium 2 - Low 4. Enhanced: Critical 0 - High 1 - Medium 2 - Low 5 (CUR-05 re-graded Medium -> Low; NEW-01 High and NEW-02 Medium added).
