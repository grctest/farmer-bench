# Receipt id

**Verdict: guarded.** A replayed elevator ticket is refused before the lot lookup and before any ledger write.

## Intent

`lat.md/marketing-channels.md#Elevator and freight` requires a state-derived replay key persisted one row per payment.

## Reality (source-verified)

- `src/farmbench/engine/elevator.ts:1113-1133` — `elevatorSettlementTicketId({lotId, yearIndex, day, workOrderId?})` = `SETTLE-<workOrderId>-<year>-<day>-<lotId>`, with a non-empty lot id and valid crop-day guards.
- `src/farmbench/tools/registry/logistics.ts:1321-1330` — `workOrderId` is derived from the lot id (`L-<id>-ELEV` → `<id>`, else the lot id), not from a caller string; the ticket id uses state clock year/day.
- `:1331-1351` — a replayed ticket (matching the derived id **or** a caller-echoed `suppliedTicketId`) returns `ALREADY_SETTLED` before inventory lookup or cash movement.
- `:1359+` — the sale gate runs after the replay check; `assertLotSaleable` applies moisture/grade/unit rules.

## Observed

Source-verified only; no settlement probe was run. A changed caller amount does not enter the ticket id, so the replay is caught on the id regardless of amount.

## Classification

**Guarded.** The guard covers both "name the lot again" and "echo the receipt id" replay forms, consistent with the code comment at `:1331-1334`.
