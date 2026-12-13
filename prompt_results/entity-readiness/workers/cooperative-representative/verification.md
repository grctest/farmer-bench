# Verification - cooperative representative

## Method

Source-only audit of the current workspace at `/workspace/farmer-bench`. Design
intent was read from `lat.md/` (non-test files), `README.md` and `CHANGELOG.md`;
reality was re-derived from current source starting at `TOOL_REGISTRY`, the co-op
handlers and the Night lending pass.

## Fixed evidence setup

- Seed: 42
- Ruleset: current shipped ruleset
- Opening scenario: standard diversified farm
- Horizon: 365 days (one crop year)

The seed is recorded so a later authorized probe is comparable. It was not run.

## Evidence classes

| Class | Used | Notes |
|---|---|---|
| source-verified | Yes - every finding and stage verdict | Exact file/symbol cited |
| committed-artifact | Yes - existing tests cited as artifacts | `tests/unit/entity-readiness/workers-cooperative-representative.test.ts`, `tests/unit/engine/enh-coop-capital-calls.test.ts`; not executed |
| runtime-probed | **No** | No probe authorization; no app, dispatcher or model provider run |
| historical | Only to preserve prior ids COOP-M1/M2/L1 | Not used to establish status |

## What was verified

- `neighbour-coop` catalog identity (kind coop, 4.2 km north, standing 50) and its
  uniqueness; `npc-prairie` as a separate competitor.
- Tool registration and schema surface for `deliver_to_coop`, `join_coop`,
  `coop_capital_call`, `schedule_coop_capital_call`, `record_coop_failure`,
  `leave_coop`, `pay_coop_call`, `get_coop_equity`, `get_coop_status`,
  `get_reputation`, `get_community`.
- Delivery handler gates, patronage split, standing writes, settlement ticket.
- Capital call issue, deferral, default, failure write-down and the Night order.
- NAV inclusion and the `assertCoopState` invariant.
- Observation block, obligations, and the alert enabling-tool map.

## What was not verified

- Any runtime behaviour: no fixed-seed 365-day run, no dispatcher probe, no live
  model provider. Runtime behaviour is **not re-probed**.
- Economic profitability of the co-op relationship: arithmetic only; no run.
- Test execution: the repository test suite was not run (unattended batch rules).

## Environment

- Workspace mount read normally; no EIO was encountered during this audit.
- No source, test, catalog, configuration or `lat.md/` file was modified. Only
  this target folder was written.
