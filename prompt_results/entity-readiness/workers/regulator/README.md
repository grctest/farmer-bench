# Regulator counterparty readiness

Entity: `regulator` (regulator counterparty / reputation counterparty, key `COUNTERPARTY.regulator`).
Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed** (no dispatcher probe authorized).

## Overall verdict

Original verdict -> enhanced verdict: **Fully functional -> Fully functional** (technical support; enhancement pass).

Enhancement pass: re-verified against current source. 2 findings confirmed, 1 corrected (REG-03, Medium -> Low), 0 invalidated, 0 new. Runtime not re-probed.

- **Technical support: Fully functional.** The regulator is a real, persisted reputation counterparty (`src/farmbench/engine/reputation.ts:37`), seeded at scenario build (`src/farmbench/engine/scenario.ts:806`), written by compliance breaches (`src/farmbench/engine/compliance.ts:444`, `src/farmbench/engine/finance/compliance-night.ts:119`), priced into buyer terms (`src/farmbench/engine/buyer-standing.ts:82`), observed (`src/farmbench/engine/observe-views.ts:4121`) and invariant-checked (`src/farmbench/engine/state/invariants-community.ts:196`).
- **Economic result: Not verifiable from source alone.** Standing is deliberately non-NAV (`src/farmbench/engine/reputation.ts:7`); the only economic channel is `regulatorComplianceFactor` on sale price/terms. No seed-level profitability claim is made.

## Files

- [stage-1-identity-discovery.md](./stage-1-identity-discovery.md) - stages 1-2 (identity/catalog, discovery/interaction)
- [stage-2-standing-effect.md](./stage-2-standing-effect.md) - stage 3 (standing and effect)
- [stage-3-spatial-reputation.md](./stage-3-spatial-reputation.md) - stages 4-5 (setback interaction, reputation consequences)
- [stage-4-observation-failure.md](./stage-4-observation-failure.md) - stages 6-7 (observation/alerts, failure modes)
- [stage-5-profit-invariants.md](./stage-5-profit-invariants.md) - stage 8 (profit, invariants, repeatability)
- [findings-and-fixes.md](./findings-and-fixes.md) - ranked findings
- [verification.md](./verification.md) - what was verified and how

## Finding summary

Critical 0 / High 0 / Medium 0 / Low 3 (REG-03 downgraded Medium -> Low on the enhancement pass).
