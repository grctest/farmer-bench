# Stage 6 - Settlement cents

Question: *does `elevatorSettlementCents` match the ticket total posted to cash or receivables?*

Verdict: **Not functional as a settlement helper; the live ticket itself reconciles.** `elevatorSettlementCents` has no internal caller. Its object overload equals `buildSettlementTicket(input).netCents` by construction, but its numeric overload is a different legacy formula that omits scale shrink and every dockage line, so it overstates what the elevator pays. The number actually posted to cash is the ticket net, and that does match cash.

Design-doc basis: `lat.md/finance.md` (Final finance parity pass - idempotent settlement and observation parity), `lat.md/marketing-channels.md` (Elevator and freight), `lat.md/api-barrels.md` (Engine facets).

## Evidence matrix

| Gate | Status | Basis |
| --- | --- | --- |
| Exposed | Yes | public barrel `src/farmbench/public/engine-markets.ts:38`, `api-manifest.json` |
| Reachable | **No live caller** | only barrels + `src/farmbench/validity/authority-map.ts:39-45` |
| Executed | Yes | probe computes both overloads against the live ticket |
| Effective | No | numeric overload overstates by the shrink/dockage it ignores |
| Observable | Yes | `settlementCents`, `settlementTicket`, `ticketLines` returned by the tool |
| Settled/durable | Yes for the live ticket | `settlementCashReconciliation` guards the posting |
| Repeatable/economical | Yes | pure arithmetic |

## Trace

- Tool/schema: `settle_elevator` result `settlementCents` (`logistics.ts:2159`).
- Handler: `const settlementCents = settlementTicket.netCents` (`logistics.ts:2002`).
- Engine mutation: `src/farmbench/engine/elevator.ts#elevatorSettlementCents` (`elevator.ts:296-311`): object overload -> `buildSettlementTicket(...).netCents`; numeric overload -> `max(0, qty*price - discount - drying)`.
- Scheduler/Night caller: none.
- Persisted state/invariants: the posted settlement stores `netCents: cashPosted` (`logistics.ts:2027-2034`), validated at `invariants.ts:761-788`.
- Observation/alert: none.
- Ledger/NAV: `sellSpotLot` revenue (`src/farmbench/engine/markets.ts:1040-1044`) plus the dockage and queue postings (`logistics.ts:1944-1985`).

## Probe evidence (`seed 1`, `bun /tmp/opencode/elevator-probe.ts baseline`)

```
ticketNet:                    436912
elevatorSettlementObject:     436912   (same input, same formula)
elevatorSettlementLegacyNumeric: 443122
liveSettlementCents:          436912
legacyVsLive:                 6210     (= moisture shrink the numeric form omits)
cashDelta:                    436912
```

On the dry baseline (US No. 1, 14%) all four agree at `460000`, which is exactly the trap: the legacy form agrees only when there is no shrink or dockage.

`src/farmbench/validity/authority-map.ts:39-45` already records `elevatorSettlementCents` as `advisory-no-caller` with the rationale "Legacy published calculator with no internal caller; live settlement uses buildSettlementTicket and the rate-based grade discount." `marketing-channels.md:77` documents the same split. The docs are honest; the prompt's rule still makes a published function with no caller a defect to record.

## What works

- The object overload cannot drift from the ticket: it delegates to it.
- The live ticket net is exactly the cash delta in every successful probe (`baseline`, `bin-mixing`, `matrix`, `day-loop`), and a variance fails closed.
- `settlementCashReconciliation` (`elevator.ts:1197-1206`) is live at `logistics.ts:2010` and guards the posting.

## What is broken or missing

1. **F-09 (Medium)** - `elevatorSettlementCents` has no caller and its numeric overload omits shrink and dockage (`legacyVsLive 6210`), so an agent that plans with it overestimates proceeds.
2. `elevatorSettlementWithReputation` (`elevator.ts:1321-1347`) also has no caller; it is another published settlement-shaped helper that no path uses.
3. The economic price itself is inflated by double standing (F-03), so "matches cash" does not mean "matches the correct price".

## How to fix

- Either remove both helpers from the public barrel or make the numeric overload derive from the same ticket inputs (and throw if shrink/dockage are omitted). Add a caller-presence check so a published settlement helper cannot be dead.
- Add an assertion that `elevatorSettlementCents(input) === buildSettlementTicket(input).netCents` for every input shape.
- Fix F-03 so the ticket price is the single-application price.

## Regression scenarios

- Positive: for any `SettlementTicketInput`, `elevatorSettlementCents(input)` equals the ticket net and the posted cash.
- Negative: the legacy numeric form is removed or refuses instead of returning an over-optimistic number; a dead-helper scan fails when a new settlement-shaped export has no caller.
