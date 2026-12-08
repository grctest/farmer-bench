# Regulator verification

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset in the workspace
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no fixed-seed dispatcher probe was authorized; the harness was not run).

## Verified (source-verified)

- `COUNTERPARTY.regulator` exists and is pre-seeded at opening (`src/farmbench/engine/reputation.ts:37`, `src/farmbench/engine/scenario.ts:806`).
- Score is persisted, bounded and banded (`src/farmbench/engine/reputation.ts:71`, `:99`, `:494`).
- Violations write the regulator key with -12/-4 (`src/farmbench/engine/reputation.ts:281`).
- Compliance sweep and inspection lottery call the writer (`src/farmbench/engine/compliance.ts:444`, `src/farmbench/engine/finance/compliance-night.ts:119`).
- Regulator standing prices buyer terms through `regulatorComplianceFactor` (`src/farmbench/engine/buyer-standing.ts:82`).
- Standing is observed (`src/farmbench/engine/observe-views.ts:4121`) and invariant-checked (`src/farmbench/engine/state/invariants-community.ts:196`).

## Not verified

- Actual dispatcher success of `get_reputation`/`file_report` on a live 365-day run.
- Economic materiality of the ±1.25% regulator term factor across a season.

## Queries used

- `rg "regulator|recordViolationReputation|regulatorStandingView|regulatorComplianceFactor" src`
- `rg "createReputationState" src`
- `rg "regulator" src/farmbench/catalog/data`
- `rg "reputation|counterpart" src/farmbench/engine/state`

## Evidence-class summary

- source-verified: all material claims.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied upon.

## Verdict

Fully functional (technical support). Economic result: not verifiable from source alone.

## Enhancement pass

Re-verified from current source (no runtime, no dispatcher probe, no lat CLI):

- REG-01: `regulatorStandingView.nextEnablingTool` still branches only on `openViolations > 0` (`src/farmbench/engine/reputation.ts:461-480`), and `violations` includes inspected entries (`src/farmbench/engine/finance/compliance-night.ts:105-115`) - **confirmed**.
- REG-02: `violations` still increments on every negative delta regardless of counterparty or reason (`src/farmbench/engine/reputation.ts:236-243`) - **confirmed**.
- REG-03: **corrected** Medium -> Low. The direct `adjustReputation` at `src/farmbench/engine/compliance.ts:704-709` does bypass `violationMarks`, but the MMP penalty is once-per-year via `mmp_penalized:<year>` (`:651-652`) and no other writer charges the same condition; `recordViolationReputation` callers are limited to filing-requirement ids and `inspection` (`:444`, `:564`; `src/farmbench/engine/finance/compliance-night.ts:119`).

Queries/reads used: `recordViolationReputation`, `mmp` in `engine/compliance.ts`, `regulatorStandingView`, `createReputationState`; direct reads of `engine/reputation.ts`, `engine/compliance.ts:400-710`, `engine/finance/compliance-night.ts:90-120`, `engine/buyer-standing.ts`, `engine/scenario.ts:795-811`.

Evidence-class summary: source-verified 3; committed-artifact 0; runtime-probed 0; historical 0. Runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days would be the fixed setup if probed).
