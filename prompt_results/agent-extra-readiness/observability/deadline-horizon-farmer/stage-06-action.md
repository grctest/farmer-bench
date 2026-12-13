# Stage 6 - Action

## Contract

The agent must be able to take the enabling action before the deadline and
settle it in state.

## What works (source-verified)

- Obligation deadlines name `get_upcoming_obligations`
  (`observe-alerts.ts:272-287`), a registered read tool
  (`tools/registry/finance.ts:1056,1116`).
- Named deadlines name concrete action tools where the authority exists:
  `schedule_delivery`, `settle_specialty_contract`, `settle_option`,
  `close_position`, `give_lease_notice`, `get_lease_status`,
  `enroll_insurance`, `file_acreage_report`, `report_crop_loss`,
  `get_negotiation_status`, `reinstate_certification`
  (`observe-alerts.ts:553-730`), each validated against the live registry in
  `push` (`526-546`).
- The RMA Dec 10 cutoff names `report_crop_loss`
  (`observe-views.ts:4487`).

## What is broken or missing

- **D-01 (Medium):** insurance premium deadlines (RMA and per policy) and
  certification expiry are published without an enabling tool
  (`observe-alerts.ts:642-647,672-677,685-691`), so the agent has to guess the
  action.
- **D-06 (Low):** `obligationDeadline` publishes
  `validateRegisteredToolReference(...).tool` without checking `.ok`
  (`observe-alerts.ts:272-287`); `namedDeadlines`' `push` does check
  (`526-546`). A future rename would advertise a phantom tool.
- Scheduled co-op capital calls and contractor bookings get no tool from
  `scheduledDeadline` except plant/drill bookings (`observe-alerts.ts:471-495`),
  even though `coop_capital_call` and `cancel_contractor_booking` exist.

## Evidence

| Claim | Source |
| --- | --- |
| Obligation read tool | `observe-alerts.ts:272-287`; `finance.ts:1056` |
| Named tools | `observe-alerts.ts:526-546,553-730` |
| Missing tools | `observe-alerts.ts:642-647,672-677,685-691` |
| Scheduled tool gap | `observe-alerts.ts:471-495` |

Actual settlement before each deadline: **not re-probed**.
