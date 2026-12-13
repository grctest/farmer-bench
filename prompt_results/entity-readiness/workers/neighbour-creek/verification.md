# Verification - neighbour creek

## Method

Source-only audit of the current `/workspace/farmer-bench` workspace. Intent
from `lat.md/` (non-test), `README.md`, `CHANGELOG.md`; reality re-derived from
`catalog/data/community/neighbours.json`, `registry/community.ts`,
`engine/community.ts`, `engine/reputation.ts`, `engine/crop-interventions.ts`,
`registry/field-work.ts`, `registry/manure.ts`, `registry/water.ts`,
`engine/water-rights.ts`, `engine/observe.ts`, `engine/tick.ts` and
`engine/state/invariants.ts`.

## Fixed evidence setup

Seed 42, current ruleset, standard diversified farm, 365-day horizon.

## Evidence classes

| Class | Used | Notes |
|---|---|---|
| source-verified | Yes - all findings and verdicts | exact file:line |
| committed-artifact | Cited only | existing water/community tests; not executed |
| runtime-probed | **No** | no probe authorization; no app, dispatcher or provider run |
| historical | No | prior reports not used for status |

## Verified

- Catalog record (0.4 km south, water body) and persisted neighbour state.
- `get_community`/`get_reputation` discovery and the `neighbour:` key.
- Drift exposure and the field-relative complaint path.
- `waterSetbackGate` and its single advisory consumer.
- Manure setback check reading the field water distance.
- `set_field_setbacks` bounds and persistence.
- Standing clamp, complaint mirroring and mitigation.
- Persistence across the year boundary.

## Not verified

- Any runtime dispatch or 365-day run (not authorized). Runtime behaviour is
  **not re-probed**.
- Economic viability: arithmetic only; no run.
- Test execution (suite not run under the unattended batch rules).

## Environment

Workspace mount read normally; no EIO encountered. No source, test, catalog,
config or `lat.md/` file modified; only this target folder was written.
