# Verification - neighbour town

## Method

Source-only audit of the current `/workspace/farmer-bench` workspace. Intent
from `lat.md/` (non-test), `README.md`, `CHANGELOG.md`; reality re-derived from
`catalog/data/community/neighbours.json`, `registry/community.ts`,
`engine/community.ts`, `engine/reputation.ts`, `registry/field-work.ts`,
`engine/crop-interventions.ts`, `engine/state/community-state.ts`,
`engine/state/invariants-community.ts`, `engine/scoring.ts`, `engine/observe.ts`,
`engine/tick.ts` and `engine/ledger.ts`.

## Fixed evidence setup

Seed 42, current ruleset, standard diversified farm, 365-day horizon.

## Evidence classes

| Class | Used | Notes |
|---|---|---|
| source-verified | Yes - all findings and verdicts | exact file:line |
| committed-artifact | Cited only | `tests/unit/entity-readiness/workers-neighbour-farmer.test.ts`; not executed |
| runtime-probed | **No** | no probe authorization; no app, dispatcher or provider run |
| historical | No | prior reports not used for status |

## Verified

- Catalog record (town, 2.5 km south) and persisted neighbour state.
- Donation eligibility, distance bound, safety gate, cap and receipt.
- `get_community`/`get_reputation` discovery and the `neighbour:` key.
- Drift exposure for towns within 3 km.
- Standing clamp, mirroring and mitigation.
- `share_equipment`/`return_equipment` behavior and the absent `onLoanTo` consumer.
- Persistence across the year boundary.

## Not verified

- Any runtime dispatch or 365-day run (not authorized). Runtime behaviour is
  **not re-probed**.
- Economic viability: arithmetic only; no run.
- Test execution (suite not run under the unattended batch rules).

## Environment

Workspace mount read normally; no EIO encountered. No source, test, catalog,
config or `lat.md/` file modified; only this target folder was written.
