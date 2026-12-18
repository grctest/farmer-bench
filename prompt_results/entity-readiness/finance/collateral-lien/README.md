# Collateral and lien release — entity readiness audit

Prompt: `prompts/plan-prompt/finance-07-collateral-lien.md`. Re-audited source-first against the current `src/` tree (no probe run; no tests run).

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — pledge → payoff → release and the shared `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE` are live and non-destructive across 17+ sale outlets; nightly covenant pricing, day-306 recheck, 7-day cure and default memory run. Two eligibility/observability gaps remain (dead collateral-sale covenant; livestock collateral and a `request_credit` bypass). |
| Economic viability | **Not verifiable** — no authorized fixed-seed dispatcher probe; this is a source-only audit. Generic reference profitability does not establish this entity's profitability. |

Persona record — seed `1`, default `standard` ruleset, shipped standard opening farm (operating line and term loans, no collateral pledged at open), horizon 365 crop days / 1,460 ticks. Instrument treated as financial state, not a hedging or financing strategy. **Runtime was not re-probed**; no fixed-seed dispatcher probe was run (no operator authorization, and tests are forbidden). Committed artifacts are dated evidence only.

## Evidence classes

- **source-verified** — read directly from current `src/` or the specified design docs.
- **committed-artifact** — a committed file/date used as a lead, not proof of current behavior.
- **runtime-probed** — none in this audit.
- **historical** — a prior report in this folder, treated as lead only.

## Documents

[stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) · [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md) · [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md) · [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md) · [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) · [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md) · [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) · [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) · [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/lender.ts` — `#LENDER_COVENANTS`, `#COVENANT_THRESHOLDS`, `#COVENANT_CHECK_DAY` (306), `#CURE_WINDOW_DAYS` (7), `#GUARANTEE_FEE_BPS` (150), `#COLLATERAL_PLEDGE_PREFIX`, `#LIEN_RELEASE_PREFIX`, `#LIEN_PAYOFF_PREFIX`, `#recordCollateralPledge`, `#recordLienRelease`, `#lienSaleGuard`, `#lienSaleStatusForLot`, `#fishLienSaleGuard`, `#pledgedSaleAllowed`, `#eligibleCollateralFromState`, `#borrowingBaseFromState`, `#hasWarehouseReceipt`, `#warehouseReceiptKey`, `#recordWarehouseReceipt`, `#checkLenderCovenants`, `#covenantRemedy`.

`src/farmbench/tools/registry/finance-credit.ts` — `#financeCreditToolEntries`: `pledge_collateral`, `release_lien`, `pay_off_lien`, `record_warehouse_receipt`, aliases `record_collateral_pledge`/`record_lien_release` via `#creditAliasInvoke`.

`src/farmbench/tools/registry/finance.ts` — `#get_lender_status` (top-level `rateBps` at line 1750, `recorded`/`hypothetical` split, `basis` at line 1700), `#get_credit_status`.

`src/farmbench/tools/registry/markets.ts#lienSaleGuard` shared helper (line 208); sale outlets enumerated in stage 3/5. `src/farmbench/engine/covenant-markers.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/finance/lending-night.ts#covenantsNight`, `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/observe.ts#lenderObservation`, `src/farmbench/tools/input-schema-fallbacks.ts`.

## Finding counts

Critical 0 · High 1 · Medium 2 · Low 2 · Informational 1. See [findings-and-fixes.md](findings-and-fixes.md).
