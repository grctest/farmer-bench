# Collateral and lien release — entity readiness audit

Prompt: `prompts/plan-prompt/finance-07-collateral-lien.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — pledge/payoff/release and the shared lien sale guard are live across 17 outlets, but a *refused* sale still writes a permanent covenant marker. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) · [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md) · [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md) · [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md) · [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) · [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md) · [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) · [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) · [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/lender.ts#LENDER_COVENANTS` · `#COVENANT_THRESHOLDS` · `#COVENANT_CHECK_DAY` (306) · `#GUARANTEE_FEE_BPS` (150) · `#lienSaleGuard` · `#SALE_REQUIRES_LIEN_RELEASE` · `#lienSaleStatusForLot` · `#recordCollateralPledge` · `#recordLienRelease` · `src/farmbench/tools/registry/finance-credit.ts` (`pledge_collateral`, `release_lien`, `pay_off_lien`, aliases `record_collateral_pledge`, `record_lien_release`) · `src/farmbench/tools/registry/finance.ts#get_lender_status`.
