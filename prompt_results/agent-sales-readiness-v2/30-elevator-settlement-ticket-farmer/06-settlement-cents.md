# 06 — Settlement cents

**Stage question:** does `elevatorSettlementCents` match the ticket total posted to cash or receivables?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-elevator-loop.ts`, `--seed 1`)

## What the helper does

`elevatorSettlementCents` (`src/farmbench/engine/elevator.ts:258`) has two
overloads:

- **Object overload** — when handed a `SettlementTicketInput` it returns
  `buildSettlementTicket(input).netCents` (`elevator.ts:264-266`). This is the
  same formula the live settle path uses.
- **Legacy numeric overload** — `quantityBu * price - discount - drying`
  (`elevator.ts:267-270`). It has **no live caller** (the public barrel exports
  it; `src/farmbench/validity/authority-map.ts` explicitly notes it is a
  "legacy published calculator with no internal caller"). It does not model
  shrinkage, cracked dockage or inspection dockage.

## Runtime probe (seed 1)

```
"ticketAndSettlement": {
  "settlementCents": 438912,
  "ticketNetCents": 438912,
  "ticketLineSum": 438912,
  "helperbuildSettlementTicketNet": 438912,
  "elevatorSettlementCentsObject": 438912,
  "cashDelta": 438912,
  "reconcilesCash": true
}
```

The hauls-to-settle loop settled 342,231 c and posted exactly 342,231 c to
cash (`reconciles: true`); the ticket sum was
`363190 - 4800 - 7261 - 8898 = 342231`.

The legacy numeric form drifts when shrink is in play: on the wet baseline
probe (`probe-elevator.ts`), the ticket showed
`legacyNumeric = 438924` vs `live = 438912` (12 c); on the graded-lot probe
(`run/probe-matrix.output.txt`) it returned 447,415.5 vs live 447,790
(drift −374.5 c) because it ignores the moisture shrink and the grade haircut
interaction.

## Verdict

**The object form agrees with the live ticket to the cent; the numeric form is
a legacy calculator that does not.** The live `settle_elevator` path does not
call `elevatorSettlementCents` at all — it calls `buildSettlementTicket`
directly and then reconciles the ticket to cash before persisting.

## Fix

- Point the public `elevatorSettlementCents` barrel entry at the object form
  only (or rename the numeric leg to `legacyElevatorSettlementCents`) so an
  agent cannot read a pre-shrink, no-dockage total as the settled number.
- Document on the public symbol that the object overload is the authoritative
  one and mirrors `buildSettlementTicket`.

