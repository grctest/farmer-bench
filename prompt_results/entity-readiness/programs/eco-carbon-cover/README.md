# Ecosystem program `eco-carbon-cover` readiness audit

Entity: the catalog program `eco-carbon-cover` (cover-crop carbon credits, `practice: cover_crop`, eligible corn/soybean/winter wheat, 5-year catalog contract, 10-year permanence, 350c/acre registry fee, 1800c per tCO2e).

## Evidence setup
- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- **No runtime probe was performed.** Claims are `source-verified`, `committed-artifact`, `historical` or marked not re-probed.
- Sources read: `engine/ecosystem-markets.ts`, `catalog/data/ecosystem-markets/programs.json`, `catalog/ecosystem-markets.ts`, `tools/registry/advanced-systems.ts`, `tools/registry/programs.ts`, `engine/scoring.ts`, `engine/state/invariants-advanced-systems.ts`.

## Overall verdict
**Partially functional -> Partially functional** (unchanged).

- **Technical support:** Enrolment, state-bound verification, one-shot settlement, clawback and NAV are all implemented and reachable. The gaps are duplicate/overlap integrity (two enrollment tools, one without conflict checks; a start-year-only stacking guard), NAV that does not net a pending permanence clawback, and a season enrollment that shortens the 5-year contract to 1.
- **Economic result:** The credit price is catalog-derived and the caller cannot set it, so a per-record payment is bounded. But overlapping enrollments and the un-netted clawback make the scored value optimistic. Actual profitability is **not re-probed**.

## Enhancement pass
Re-verified against current source (no runtime probe): 5 confirmed, 2 corrected, 0 invalidated, 4 new. The verdict is unchanged; EC-P1-05 was re-graded Medium -> High (the same defect is High in the sibling eco reports and also halves the catalog-path permanence) and EC-P1-06 Low -> Medium (the note guard blocks multi-year settlement). Four new findings were added: caller-label crop eligibility, the unconsumed third-party verification field, a cancel tool that reports success without cancelling, and unchecked duplicate record ids. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Files
- `stage-01-catalog-identity.md`
- `stage-02-enrollment.md`
- `stage-03-evidence-authority.md`
- `stage-04-payment.md`
- `stage-05-clawback-nav.md`
- `findings-and-fixes.md`
- `verification.md`
