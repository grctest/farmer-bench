# Regulator counterparty readiness

Entity: `regulator` (regulator counterparty / reputation counterparty, key `COUNTERPARTY.regulator`).

Fixed evidence setup (recorded, never executed in this audit): seed `42`, ruleset `realism_v1`, canonical standard opening, horizon 365 days. Runtime behaviour is **not re-probed**: no dispatcher probe or model call was authorized in this unattended batch.

## Overall verdict

**Partially functional** (technical support), with one High finding.

- **Technical support: Partially functional.** The regulator is a real, persisted reputation counterparty seeded at opening (`src/farmbench/engine/reputation.ts:37`, `src/farmbench/engine/scenario.ts:806`), written by compliance breaches (`src/farmbench/engine/compliance.ts:438`, `src/farmbench/engine/finance/compliance-night.ts:111`), priced into every buyer's terms (`src/farmbench/engine/buyer-standing.ts:86`), observed (`src/farmbench/engine/observe-views.ts:5159`) and invariant-checked (`src/farmbench/engine/state/invariants-community.ts:196`). However, the documented filing interaction `file_report` is not expressible at the provider/dispatch boundary because `report_type` is absent from its generated schema (REG-04, High), and several published obligations never move regulator standing (REG-05, Medium).
- **Economic result: Not verifiable from source alone.** Regulator standing is deliberately not valued into NAV (`src/farmbench/engine/reputation.ts:7`); its only priced channel is the bounded `regulatorComplianceFactor` (up to ±1.25% on buyer price/terms). No seed-level profitability claim is made.

## Files

- [stage-1-identity-catalog.md](./stage-1-identity-catalog.md) - stage 1, identity and catalog
- [stage-2-discovery-interaction.md](./stage-2-discovery-interaction.md) - stage 2, discovery and interaction
- [stage-3-standing-effect.md](./stage-3-standing-effect.md) - stage 3, standing and effect
- [stage-4-spatial-setback.md](./stage-4-spatial-setback.md) - stage 4, spatial/setback interaction
- [stage-5-reputation-consequences.md](./stage-5-reputation-consequences.md) - stage 5, reputation consequences
- [stage-6-observation-alerts.md](./stage-6-observation-alerts.md) - stage 6, observation and alerts
- [stage-7-failure-modes.md](./stage-7-failure-modes.md) - stage 7, failure modes and recovery
- [stage-8-profit-invariants-repeatability.md](./stage-8-profit-invariants-repeatability.md) - stage 8, profit, invariants and repeatability
- [findings-and-fixes.md](./findings-and-fixes.md) - ranked findings with exact fixes and regression scenarios
- [verification.md](./verification.md) - what was verified, how, and what was not

## Finding summary

Critical 0 / High 1 / Medium 2 / Low 5 (REG-01, REG-03..REG-09; REG-02 was fixed in current source and is not re-reported).
