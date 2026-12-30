# Receipt id

## Scope

`elevatorSettlementTicketId` must be state-derived so a replayed elevator
settlement ticket is refused.

## Docs and source

- `lat.md/marketing-channels.md#Elevator and freight` — state-derived replay
  key persisted as one row per payment; a retry echoing the lot or the receipt
  id is refused before any ledger write.
- `lat.md/provenance-integrity.md#Canonical hashing` — deterministic identity
  from persisted state.
- `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` (`:1177`),
  `#persistElevatorSettlement` (`:1199`)
- `src/farmbench/tools/registry/logistics.ts` `settle_elevator` (`:1486`)

## Runtime probe (seed 1, dispatcher)

Fixture: opening seed-1 state plus a 100 bu `L-PROBE-CORN` lot in
`storageStructureId: "elevator"`, day 1, year 0.

Call 1 — `invokeTool('settle_elevator', { lotId: 'L-PROBE-CORN' })`:

- `code: "OK"`; the tool returned the derived id
  `SETTLE-L-PROBE-CORN-0-1-L-PROBE-CORN`
  (`elevatorSettlementTicketId({ lotId, yearIndex: 0, day: 1, workOrderId: 'L-PROBE-CORN' })`).
- persisted `elevator.settlements`: 1 row with the same `ticketId`.
- cash `+46,000 c`; NAV `-4,000 c` (the synthetic lot's 50,000 c book value
  exceeded the 46,000 c settlement — not a double credit).

Call 2 — replay echoing the real receipt id:

`invokeTool('settle_elevator', { ticketId: 'SETTLE-L-PROBE-CORN-0-1-L-PROBE-CORN' })`
→ `code: "ALREADY_SETTLED"`, state hash unchanged, cash delta `0`.

Call 3 — replay echoing the receipt id and a changed amount:

`invokeTool('settle_elevator', { ticketId, lotId: 'L-PROBE-CORN', quantityBu: 10, priceCentsPerBu: 9999 })`
→ `code: "ALREADY_SETTLED"`, state hash unchanged, cash delta `0`. The early
replay guard runs before lot lookup, so a changed amount cannot re-open the
receipt.

Call 4 — fabricated ticket id on an unsettled lot:

`invokeTool('settle_elevator', { ticketId: 'SETTLE-FORGED-0-1-L-PROBE-CORN', lotId: 'L-PROBE-CORN' })`
→ caller id ignored; the tool still settled under the derived
`SETTLE-L-PROBE-CORN-0-1-L-PROBE-CORN` (the forged string never becomes a
receipt key). A fabricated id without a resolvable lot returns `UNKNOWN_LOT`
(covered by the passing unit test
`tests/unit/contractmarket-fixes-settlement-ticket.test.ts`).

## Observed state / score effects

One persisted settlement row per `(lotId, yearIndex, day, workOrderId)`;
replays leave the state hash, ledger cash and NAV untouched. The first
settlement credits cash once and posts the corresponding ledger entry.

## Verdict

**Pass.** The receipt id is derived from persisted state, the replay guard
matches both the derived id and any echoed issued id, and a changed amount
cannot produce a second credit.

Evidence class: `runtime-probed`.
