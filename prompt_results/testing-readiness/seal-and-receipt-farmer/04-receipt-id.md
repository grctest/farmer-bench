# Path 4 - Receipt id and replay

Claim under test: `elevatorSettlementTicketId` must be state-derived so a
replayed ticket is refused (and a changed amount must not double-credit).

Design basis: `lat.md/marketing-channels.md#Elevator and freight` (lines
71-77: "Settlement receipts use a state-derived replay key:
elevatorSettlementTicketId is persisted as one row per payment and a retry
echoing either the lot or the receipt id is refused before any ledger write.").
`lat.md/provenance-integrity.md#Canonical hashing` explains why state-derived
ids are the identity rule.

## Source evidence (source-verified)

- `elevatorSettlementTicketId` (`src/farmbench/engine/elevator.ts:1215`)
  validates a non-empty lot id and a real crop day (`:1221-1232`), defaults
  `workOrderId` to `'manual'` (`:1233`), and returns
  `SETTLE-<workOrderId>-<yearIndex>-<day>-<lotId>` (`:1234`). The amount is not
  part of the id.
- `persistElevatorSettlement` (`elevator.ts:1237`) refuses a duplicate
  `ticketId` and returns `replayed: true` without changing state (`:1241-1244`).
- The `settle_elevator` tool (`src/farmbench/tools/registry/logistics.ts:1406`):
  - no lot id -> `PREVIEW_ONLY` calculator, no mutation (`:1416-1432`);
  - `workOrderId` is derived from the lot id when it matches `L-...-ELEV`,
    otherwise from the lot id itself (`:1435-1438`) - never from a caller label;
  - the ticket id is derived (`:1439-1444`) and the settlement table is checked
    by derived id **or** the supplied receipt id before the lot lookup
    (`:1449-1465`), returning `ALREADY_SETTLED`;
  - lot path pricing comes from lot state (`settledLotPriceCents`,
    `:1757-1814`); caller `quantityBu`/`priceCentsPerBu` are only read in the
    no-lot calculator branch;
  - the ticket net is reconciled against cash actually posted before the
    settlement row is persisted; a variance returns
    `SETTLEMENT_RECONCILIATION_FAILED` with unchanged state (`:2007-2026`);
  - the settlement row is persisted with the state-derived id
    (`:2027-2034`), atomically with the ledger/cash return.
- `assertElevatorSettlements` (`src/farmbench/engine/state/invariants.ts:761`)
  rejects duplicate ticket ids and malformed persisted rows on every state
  validation.

## Runtime probes (runtime-probed, Bun 1.4.5)

Scratch script `/tmp/opencode/probe-movement-elevator.ts` (direct tool invoke
with a synthetic state that already contains one settlement for
`L-1-ELEV` on year 0 day 10):

| Input | Observed |
|---|---|
| `{lotId:'L-1-ELEV', quantityBu:999999, priceCentsPerBu:9999}` | `ALREADY_SETTLED`, state unchanged (same one settlement, no ledger) |
| `{lotId:'L-9-ELEV', ticketId:'SETTLE-1-0-10-L-1-ELEV'}` (echoed receipt) | `ALREADY_SETTLED`, workOrder `9` echoed, state unchanged |
| fresh state, `{lotId:'L-9-ELEV'}` | `UNKNOWN_LOT` |
| `{quantityBu:100, priceCentsPerBu:5}` | `PREVIEW_ONLY`, no mutation |
| id inputs | `SETTLE-1-0-10-L-1-ELEV`, `SETTLE-manual-0-10-L-1-ELEV`, and year 1 differs |
| day 0 | `RangeError: settlement ticket date must be a valid crop day` |

Live-surface probe (`bun src/farmbench/cli.ts play --seed 1 ...`):
`settle_elevator {lotId:'L-1-ELEV'}` returned
`{"ok":false,"code":"UNKNOWN_LOT","data":{"lotId":"L-1-ELEV"}}` - the tool is
reachable and validates the lot.

Not re-probed at runtime: a full settle of a genuinely hauled lot (requires a
multi-step harvest/haul/work-order flow). That path is source-verified above.

## Observed state changes

First settlement of a delivered lot: one `elevator.settlements` row, the lot is
consumed, cash and ledger post once. Retry: none. Replay: none.

## Rejection codes

`ALREADY_SETTLED`, `UNKNOWN_LOT`, `ELEVATOR_REJECTED` (lot sale gate),
`NOT_AT_ELEVATOR`, lien codes, `SETTLEMENT_RECONCILIATION_FAILED`,
`PREVIEW_ONLY` (calculator), plus `RangeError` on an invalid id input.

## Score effect

Exactly one cash credit per delivered lot and no credit on a replay. The
settlement net is reconciled to posted cash before persistence, so a ticket
cannot advertise more than the ledger paid.

## Verdict

**PASS.** The receipt id is a pure function of persisted lot identity, crop day
and haul order; the amount is deliberately not in the key because the guard runs
before pricing. A retry with a changed amount, or an echoed receipt id for a
different lot, is refused before any posting. See
[findings-and-fixes.md](findings-and-fixes.md) F8 (manual default) and F11
(unused `replayed` flag) for the remaining nits.
