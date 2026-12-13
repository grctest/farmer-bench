# Verification - processor counterparty

## Method

Source-only audit of the current `/workspace/farmer-bench` workspace. Intent
from `lat.md/` (non-test), `README.md`, `CHANGELOG.md`; reality re-derived from
`catalog/data/markets/markets.json`, `engine/reputation.ts`,
`engine/buyer-standing.ts`, `registry/markets.ts`, `registry/programs.ts`,
`registry/community.ts`, `registry/market-channels.ts`, `engine/observe-views.ts`,
`engine/market-system.ts`, `engine/tick.ts`, `engine/scoring.ts`,
`engine/ledger.ts` and `engine/state/invariants.ts`.

## Fixed evidence setup

Seed 42, current ruleset, standard diversified farm, 365-day horizon.

## Evidence classes

| Class | Used | Notes |
|---|---|---|
| source-verified | Yes - finding and verdicts | exact file:line |
| committed-artifact | Cited only | existing processor/standing tests; not executed |
| runtime-probed | **No** | no probe authorization; no app, dispatcher or provider run |
| historical | No | prior reports not used for status |

## Verified

- `COUNTERPARTY.processor` key, seeding and `get_reputation` exposure.
- `processorReputationKey`/`resolveProcessorReputationKey` and the absent per-id writes.
- `recordWelfareReputation`/`recordProcessorStanding` and the clawback writer.
- `send_to_processing` standing read, price/terms multipliers, blacklist block,
  slot capacity, receivable booking and pickup collection.
- Observation buyer-terms block and the reported standing deltas.
- Persistence across ticks and the year boundary.

## Not verified

- Any runtime dispatch or 365-day run (not authorized). Runtime behaviour is
  **not re-probed**.
- Economic viability: arithmetic only; no run.
- Test execution (suite not run under the unattended batch rules).

## Environment

Workspace mount read normally; no EIO encountered. No source, test, catalog,
config or `lat.md/` file modified; only this target folder was written.
