# Stage 5 - Ticket build

Question: *is `buildSettlementTicket` called by the settle tool with the real lot, not a fabricated one?*

Verdict: **Functional, with a caveat.** `settle_elevator` does call `buildSettlementTicket` with values derived from the settled lot, and the resulting net is reconciled against the cash actually posted. The caveat is that the ticket is a post-hoc audit projection, not the price authority: several of its lines are residuals and four supported lines are never populated by any live path.

Design-doc basis: `lat.md/marketing-channels.md` (Elevator and freight), `lat.md/finance.md` (Final finance parity pass - once-only settlement keys), `lat.md/tool-catalog.md` (Markets and logistics).

## Evidence matrix

| Gate | Status | Basis |
| --- | --- | --- |
| Exposed | Yes | `buildSettlementTicket` exported through `src/farmbench/public/engine-markets.ts` |
| Reachable | Yes | 4 live call sites (below) |
| Executed | Yes | probe `baseline`, `matrix`, `grade-line` all return `settlementTicket` / `ticketLines` |
| Effective | Yes | ticket net equals cash delta in every successful probe |
| Observable | Yes | `settlementTicket`, `ticketLines`, `settlementCents` returned by the tool |
| Settled/durable | Yes | `settlementCashReconciliation` gate refuses a mismatch (`SETTLEMENT_RECONCILIATION_FAILED`) |
| Repeatable/economical | Yes | pure arithmetic |

## Live callers of `buildSettlementTicket`

| Caller | Purpose |
| --- | --- |
| `src/farmbench/tools/registry/logistics.ts:2001` | the elevator settlement ticket (inside `settle_elevator`) |
| `src/farmbench/tools/registry/logistics.ts:873` | `get_elevator_matrix` preview ticket |
| `src/farmbench/tools/registry/community.ts:721` | co-op delivery ticket |
| `src/farmbench/tools/registry/community.ts:1091` | second co-op delivery path |
| `src/farmbench/engine/elevator.ts:303` | `elevatorSettlementCents` object overload (no external caller) |
| `src/farmbench/engine/elevator.ts:1339` | `elevatorSettlementWithReputation` (no external caller) |

## Fields carried into the live elevator ticket (`logistics.ts:1990-2000`)

`quantityBu`, `priceCentsPerBu` (= `max(marketPrice, priceBeforeCertification)`), `certificationPremiumCents`, `shrinkQuantityBu`, `dryingFeeCents`, `gradeDiscountCents` (residual), `crackedDockageCents`, `inspectionDockageCents`, `queueCostCents`.

Supported but **never populated by any live caller**: `unit`, `mixingDockageCents`, `mycotoxinDockageCents`, `handlingCents`, `freightCents`, `reputationPriceMultiplier` (grep of `SettlementTicketInput` fields outside `elevator.ts` finds no assignment; the only `handlingCents` match is an unrelated infrastructure field at `src/farmbench/engine/infrastructure-assets.ts:646`).

## Trace

- Tool/schema: `settle_elevator`, `get_elevator_matrix` (`logistics.ts:1403`, `789`).
- Handler: builds the ticket after the sale price and dockages are resolved (`logistics.ts:1990-2001`).
- Engine mutation: `src/farmbench/engine/elevator.ts#buildSettlementTicket` (`elevator.ts:922-1036`) validates every amount and computes `netCents = max(0, gross + deductions)`; `gross = quoteGross + certificationPremium + reputationDelta`.
- Scheduler/Night caller: none; the ticket is built synchronously.
- Persisted state/invariants: the persisted settlement stores `netCents` (the reconciled cash), guarded by `assertElevatorSettlements` (`src/farmbench/engine/state/invariants.ts:761-788`, called at `169`).
- Observation/alert: ticket lines are not surfaced in observation; only the tool result carries them.
- Ledger/NAV: `sellSpotLot` posts the cash; the ticket is checked against it.

## Probe evidence (`seed 1`)

`baseline` (wet US No. 2):

```
ticketLines: gross 460000, moisture_shrink -6210, drying_charge -8000, grade_discount -8878
ticketNet 436912 == elevatorSettlementObject 436912 == liveSettlementCents 436912
cashDelta 436912
```

`matrix` (US No. 2, 16% moisture, dest coop_contract):

```
matrixTicketLines: gross 469000, drying_charge -6000
liveTicketLines:   gross 469000, moisture_shrink -6332, drying_charge -8000, grade_discount -8878
matrixSettlementCents 463000 vs liveSettlementCents 445790
```

The matrix preview is built from buyer terms, not from the settled-lot resolver, so it is not the ticket the settle tool will pay.

## What works

- The ticket is built from the real lot's quantity, moisture, cracked share, grade provenance and the engine quote; the caller cannot supply the price.
- The ticket net is reconciled to cash before the settlement is persisted; a mismatch fails closed with the unchanged state.
- Every line is a named integer-cent amount, and the net is the sum of the lines.

## What is broken or missing

1. **F-07** - the `grade_discount` line is a residual that can absorb unrelated discounts.
2. Four supported lines (`bin_mixing_dockage`, `mycotoxin_dockage`, `handling_fee`, `freight`) never appear on the live elevator ticket even though the tool description promises "grade and mycotoxin dockage" (`logistics.ts:1410-1411`).
3. **F-05** - the matrix preview builds a different ticket from the same engine.
4. The ticket's `unit` field is never set, so a potato cwt or sunflower lb settlement through the same multiplication is not labelled.

## How to fix

- Feed the ticket from one `resolveElevatorSettlement(state, lotId, args)` shared by `settle_elevator` and `get_elevator_matrix`.
- Populate or delete the four dead lines; if mycotoxin stays folded into grade, say so in the tool description instead of promising a dockage line.
- Pass `unit: lot.unit` so the ticket prints its unit basis.

## Regression scenarios

- Positive: matrix and settle produce the same `settlementCents` and ticket lines for the same lot/destination/day.
- Negative: a forged extra `SettlementTicketInput` field cannot reach cash; a ticket/net mismatch returns `SETTLEMENT_RECONCILIATION_FAILED` with no state change.
