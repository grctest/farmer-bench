# Ecosystem-credit-integrity farmer — audit index

Lens: carbon, water-quality and biodiversity credits that must reflect real stewardship rather than paper enrollment, over a 365-day season through the public tool surface.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; claims are `source-verified` (file:line) or `committed-artifact`.

## Overall verdict: Partially functional

Verdict: Partially functional -> Partially functional (unchanged).

Enrollment, accrual, verification, payment, expiry and NAV are all wired and settle. The integrity gap is Medium: verification accepts an operations-log traceability proxy (action names matching filed log rows) rather than a measured stewardship outcome, so a diligent record-keeper can satisfy it without the land showing the practice's effect.

Enhancement pass: confirmed 2, corrected 1, invalidated 0, new 3 (NEW-01 Medium enrollment-guard asymmetry; NEW-02 Low note-marker settlement; NEW-03 Low duplicate expiry-settlement owners). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

- Technical result: every stage has a live caller; clawback and expiry are invoked from real paths.
- Economic result: verified credits settle to cash and enter NAV at a 0.5/1.0 bucket weight (scoring); the season-level delta was not re-probed.

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Enrollment](stage-2-enrollment.md)
3. [Accrual](stage-3-accrual.md)
4. [Verification](stage-4-verification.md)
5. [Permanence and expiry](stage-5-permanence-and-expiry.md)
6. [NAV](stage-6-nav.md)
7. [Profit](stage-7-profit.md)

Findings: [findings-and-fixes.md](findings-and-fixes.md). Evidence: [verification.md](verification.md).

Design docs: `lat.md/marketing-channels.md`, `lat.md/environmental-systems.md`, `lat.md/community-welfare.md`, `lat.md/validity.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
