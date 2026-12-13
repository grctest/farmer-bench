# Verification - neighbour orchard

## Method

Source-only audit of the current `/workspace/farmer-bench` workspace. Intent
from `lat.md/` (non-test), `README.md`, `CHANGELOG.md`; reality re-derived from
`catalog/data/community/neighbours.json`, `registry/community.ts`,
`engine/community.ts`, `engine/reputation.ts`, `engine/crop-interventions.ts`,
`registry/field-work.ts`, `engine/observe.ts`, `engine/tick.ts`,
`engine/scoring.ts` and `engine/state/invariants-community.ts`.

## Fixed evidence setup

Seed 42, current ruleset, standard diversified farm, 365-day horizon.

## Evidence classes

| Class | Used | Notes |
|---|---|---|
| source-verified | Yes - all findings and verdicts | exact file:line |
| committed-artifact | Cited only | existing neighbour/community tests; not executed |
| runtime-probed | **No** | no probe authorization; no app, dispatcher or provider run |
| historical | No | prior reports not used for status |

## Verified

- Catalog record (45 acres pumpkin, 1.2 km east, sensitive crop) and persisted neighbour state.
- `get_community`/`get_reputation` discovery and the `neighbour:` reputation key.
- Standing clamping, multipliers, complaint mirroring.
- Drift exposure distance/geometry and the pre-spray decision path.
- Water-setback non-applicability (not a water body).
- Equipment share/return state, invariant check, and the absence of any `onLoanTo` consumer.
- Persistence across the year boundary (state fields have no year reset).

## Not verified

- Any runtime dispatch or 365-day run (not authorized). Runtime behaviour is
  **not re-probed**.
- Economic viability: arithmetic only; no run.
- Test execution (suite not run under the unattended batch rules).

## Environment

Workspace mount read normally; no EIO encountered. No source, test, catalog,
config or `lat.md/` file modified; only this target folder was written.
