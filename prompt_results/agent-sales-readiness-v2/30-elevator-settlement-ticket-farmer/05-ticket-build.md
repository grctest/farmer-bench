# 05 — Ticket build

**Stage question:** is `buildSettlementTicket` called by the settle tool with the real lot, not a fabricated one?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-elevator-loop.ts`, `--seed 1`)

## Live-caller chain

`buildSettlementTicket` (`src/farmbench/engine/elevator.ts:884`) has live
callers in:

- `src/farmbench/tools/registry/logistics.ts:2128` — `settle_elevator`,
  building the persisted ticket for a **real inventory lot** (fields are read
  from the lot and the engine quote: `settlement.paidQuantityBu`,
  `ticketPriceCentsPerBu`, `certificationPremiumCents`, `dryingFeeCents`,
  `gradeHaircutCents`, `crackedDockage`, `inspectionDockage`, `queueCostCents`).
- `src/farmbench/tools/registry/logistics.ts:946` — `get_elevator_matrix`
  (preview only).
- `src/farmbench/tools/registry/community.ts:755` and `:1120` — donation /
  community outlets.
- `elevator.ts:265` (`elevatorSettlementCents` object overload) and `:1316`
  (`elevatorSettlementWithReputation`).

The settle path builds the ticket **after** `settledLotPriceCents`, malting,
certification, inspection reveal and cracked-grain calculation, and then
checks `settlementCashReconciliation` (`elevator.ts:1159`) against the actual
cash delta before persisting (`logistics.ts:2137-2168`). A mismatch returns
`SETTLEMENT_RECONCILIATION_FAILED` with unchanged state.

## Runtime probe (seed 1)

```
"ticketAndSettlement": {
  "code": "OK",
  "settlementCents": 438912,
  "ticketNetCents": 438912,
  "ticketLineSum": 438912,
  "helperbuildSettlementTicketNet": 438912,
  "cashDelta": 438912,
  "reconcilesCash": true,
  "settlementRecord": { "ticketId": "SETTLE-L-PROBE-T-0-1-L-PROBE-T", "netCents": 438912,
    "appliedGrade": "US No. 2", "harvestGrade": "US No. 2" }
}
```

The persisted ticket is stored on `state.elevator.settlements` with `ticketId`,
`lotId`, `netCents`, line items, gross, deductions and
`appliedGrade`/`harvestGrade`. The haul → settle probe built
`L-WO-001-ELEV` from the real (hauled) lot and produced a 4-line ticket
(363,190 − 4,800 − 7,261 − 8,898 = 342,231 c).

## Verdict

**Works.** `buildSettlementTicket` is live and receives the state-derived lot
values, not caller-provided prices. The ticket is persisted and reconciled to
cash.

## Notes

- The ticket's `mixingDockageCents` / `freightCents` / `handlingCents` lines
  are not populated by `settle_elevator`; freight and handling are posted at
  haul time, so the settlement ticket shows only the settlement-stage lines
  (gross, certification, reputation, shrink, drying, grade, cracked,
  inspection, queue).
- The no-lot branch of `settle_elevator` (`logistics.ts:1496-1516`) returns a
  `PREVIEW_ONLY` calculator result and does not call
  `buildSettlementTicket`; that branch is documented as the legacy calculator
  and posts nothing.

