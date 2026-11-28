# Stage 3 — Active-domain trigger

**Lens audit stage** of the opportunity-rotation-farmer operational loop. Verdict: PASS — newly active domains surface within the same seeded run..

## What works
- `opportunityRelevance` (profit-opportunities.ts 690–767) scores `herd`, `health`, `bootstrap_herd` (herds), `agritourism`/`energy`/`digester` (diversified), `pond`, `coop_*` (coop), `risk_*`, `custom_*`, etc. from current state; inactive domains score 0.
- `src/farmbench/engine/state-model.md#Active domains` documents state-presence activation; `activeDomains` is published in `Observation.domains` (observe.ts 2540).

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/profit-opportunities.ts#opportunityRelevance` and `engine/observe.ts#buildObservation` (`domains`).
- runtime-probed: `--seed 1` season — `tax` lever first appears at day 90, not in the opening slice; domain-tied named deadlines (`lease_notice`, `lease_renewal`, `insurance_acreage_report`, `insurance_premium_due`) appear later in the same run.

## Stage verdict
PASS — newly active domains surface within the same seeded run.
