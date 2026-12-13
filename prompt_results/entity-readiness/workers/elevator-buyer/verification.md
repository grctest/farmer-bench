# Verification - elevator buyer

## Method

Source-only audit of the current `/workspace/farmer-bench` workspace. Intent
from `lat.md/` (non-test), `README.md`, `CHANGELOG.md`; reality re-derived from
`TOOL_REGISTRY`, `spot_elevator`/receiving catalogs, `elevator.ts`,
`logistics.ts`, `foundation.ts`, `advanced-systems.ts`, `buyer-standing.ts`,
`reputation.ts`, `negotiation.ts`, `competitor-arena.ts`, `observe-views.ts`,
`ledger.ts`, `scoring.ts` and `state/invariants.ts`.

## Fixed evidence setup

Seed 42, current ruleset, standard diversified farm, 365-day horizon.

## Evidence classes

| Class | Used | Notes |
|---|---|---|
| source-verified | Yes - all findings and stage verdicts | exact file:line |
| committed-artifact | Cited only | `tests/unit/sales-tails-coop.test.ts`, `tests/unit/tools/wave-c-coop.test.ts`, `tests/unit/engine/enh-slice-09b.test.ts`; not executed |
| runtime-probed | **No** | no probe authorization; no app, dispatcher or model provider run |
| historical | No | prior reports not used for status |

## Verified

- `COUNTERPARTY.elevator`/`elevator-staff` keys, `get_reputation` exposure and
  `buyerStandingKey` folding; absence of any catalog person entity.
- `spot_elevator` channel, `get_elevator_slots`, `schedule_delivery`,
  `haul_load`, `settle_elevator`, `get_elevator_matrix`, `get_market_standing`.
- `ELEVATOR_OPERATING_HOURS_PER_DAY`, `ELEVATOR_HANDLING_CENTS_PER_BU`,
  `buyerDispositionForMoisture`, `assertLotSaleable`, `buildSettlementTicket`,
  `elevatorSettlementTicketId`, `persistElevatorSettlement`.
- NPC slot contention, queue pricing, delivery-miss penalties.
- Negotiation profile selection, `settle_negotiated_sale` gate set, expiry and
  `reopen_negotiation`.

## Not verified

- Any runtime dispatch or 365-day run (not authorized). Runtime behaviour is
  **not re-probed**.
- Economic profitability: arithmetic only.
- Test execution: the suite was not run (unattended batch rules).

## Environment

Workspace mount read normally; no EIO encountered. No source, test, catalog,
config or `lat.md/` file was modified; only this target folder was written.
