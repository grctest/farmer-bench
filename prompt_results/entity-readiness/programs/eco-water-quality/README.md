# Ecosystem program `eco-water-quality` readiness audit

Entity: the catalog program `eco-water-quality` (nutrient-management water-quality credits, `practice: nutrient_management`, eligible corn/soybean/winter wheat/oats, `measurement: soil_test`, registry verification, 3-year contract/permanence, 250c/acre fee, 900c per `lb-N-reduced`).

## Evidence setup
- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- **No runtime probe was performed.** Claims are `source-verified`, `committed-artifact`, `historical` or marked not re-probed.
- Sources read: `engine/ecosystem-markets.ts`, `catalog/data/ecosystem-markets/programs.json`, `catalog/ecosystem-markets.ts`, `tools/registry/advanced-systems.ts`, `tools/registry/programs.ts`, `engine/programs.ts`, `engine/scoring.ts`, `engine/state/invariants-advanced-systems.ts`.

## Overall verdict
**Partially functional -> Partially functional** (unchanged).

- **Technical support:** The catalog row loads, practice/crop eligibility is state-checked, enrollment persists, soil-test evidence is required at verification, and payment/clawback are live. The gaps: the season enrollment path collapses the documented 3-year contract to 1 year, the stacking guard is start-year-only, the catalog-contract enrollment skips duplicate/conflict checks, and the prompt's `programStackingAllowed` is not the ecosystem stacking gate.
- **Economic result:** The catalog price governs the payment and the caller cannot set it, so per-record value is bounded. Overlapping claims and un-netted clawback make the scored value optimistic. Actual profitability is **not re-probed**.

## Enhancement pass
Re-verified against current source (no runtime probe): 8 confirmed, 0 corrected, 0 invalidated, 4 new. The verdict is unchanged. Four new findings were added: caller-label crop eligibility, a lifetime settlement guard that blocks years 2+ of a multi-year contract, a cancel tool that reports success without cancelling (and can fine unpaid credits), and unchecked duplicate record ids. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Files
- `stage-01-catalog-identity.md`
- `stage-02-eligibility.md`
- `stage-03-enrollment.md`
- `stage-04-evidence-authority.md`
- `stage-05-payment-permanence-stacking.md`
- `findings-and-fixes.md`
- `verification.md`
