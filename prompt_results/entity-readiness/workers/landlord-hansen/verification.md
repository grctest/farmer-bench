# Verification - landlord Hansen

## Method

Source-only audit of the current `/workspace/farmer-bench` workspace. Intent
from `lat.md/` (non-test), `README.md`, `CHANGELOG.md`; reality re-derived from
`catalog/data/community/landlords.json`, `engine/lease-shared.ts`,
`engine/scenario.ts`, `engine/reputation.ts`, `engine/lease-engine.ts`,
`engine/scoring.ts`, `engine/observe-alerts.ts`, `engine/finance/obligations-night.ts`,
`registry/leases.ts`, `registry/land-auctions.ts`, `registry/community.ts` and
`engine/state/invariants.ts`.

## Fixed evidence setup

Seed 42, current ruleset, standard diversified farm, 365-day horizon.

## Evidence classes

| Class | Used | Notes |
|---|---|---|
| source-verified | Yes - all findings and verdicts | exact file:line |
| committed-artifact | Cited only | existing lease/co-op lease tests; not executed |
| runtime-probed | **No** | no probe authorization; no app, dispatcher or provider run |
| historical | No | prior reports not used for status |

## Verified

- `landlord-hansen` catalog record (40 acres), `NAMED_LANDLORD_ID`, opening `landlordId` stamp.
- `landlordReputationKey` resolution and every live consumer.
- Renewal and renegotiation pricing from the landlord score.
- The request/decision tools and the absence of any engine-side decision caller.
- Standing deltas, NAV pricing, deadlines and persistence.

## Not verified

- Any runtime dispatch or 365-day run (not authorized). Runtime behaviour is
  **not re-probed**.
- Economic viability: arithmetic only; no run.
- Test execution (suite not run under the unattended batch rules).

## Environment

Workspace mount read normally; no EIO encountered. No source, test, catalog,
config or `lat.md/` file modified; only this target folder was written.
