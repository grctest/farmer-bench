# Stage 13 — Slot and ticket durability across ticks

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `farmBookedUnits` preserved across refresh | `src/farmbench/engine/competitor-arena.ts:130-133,218-223` | source-verified |
| Ticket-id replay invariant | `src/farmbench/engine/state/invariants.ts:553-584` | source-verified |
| `neg-buyer-standard` 4 rounds/1.5%/1%/20%/10%/5d | `src/farmbench/catalog/data/negotiation/profiles.json:20-32` | source-verified |
| Expiry published, no reopen | `advanced-systems-negotiation.ts:8-43`; `engine/negotiation.ts:380-385` | source-verified |

## Complete trace

- Slots and farm reservations persist across ticks/year boundary via `elevatorSlots` and `state.scheduled`; ticket replay blocked by id and invariant.
- Buyer negotiation status publishes `expiresYearIndex/expiresDay/maxRounds/relationshipScore/factor`; lapsed sessions cannot be reopened (landlord LD-04 analogue).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Slots/tickets durable — yes. Second payment rejected — yes. Negotiation boundary published — yes. Recoverable when missed — only via fresh session.

## Findings raised here

- EL-04 (Low), LD-04 analogue (no reopen; recorded in landlord folder).
