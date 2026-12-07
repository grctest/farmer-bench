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
