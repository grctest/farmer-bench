# Findings and fixes - `insurance_adjuster`

## INS-A1 - Adjuster standing is deliberately neutral (Low)

- Evidence: `standingNeutral: true` (`src/farmbench/engine/insurance-engine.ts:88`) means the relationship has no reputation consequence; that is coherent but means 'best/worst relationship' reduces to claim readiness.
- Fix: Document the neutrality in the status payload so agents do not search for a standing lever.
- Positive regression: Status states the adjuster is standing-neutral.
- Negative regression: No hidden reputation mutation occurs on a claim.
