# Stage 13 — Slot and ticket durability across ticks

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Persisted settlements with ticketId/year/day | `src/farmbench/tools/registry/logistics.ts:1864-1881` | source-verified |
| Slots preserve farmBookedUnits across year boundary | `src/farmbench/engine/competitor-arena.ts:123-133,218-223` | source-verified |
| Duplicate ticket invariant | `src/farmbench/engine/state/invariants.ts:541-572` | source-verified |
| Buyer profile expiry published | `src/farmbench/tools/registry/advanced-systems-negotiation.ts:24-26` | source-verified |

## Complete trace

- A booked slot and issued ticket persist in `state.competitors.elevatorSlots`/`state.elevator.settlements` across ticks and year boundary by state shape.
- `assertStateInvariants` rejects a second payment on the same ticket id.
- `neg-buyer-standard` boundary (4/1.5/1/20/10/5) is in the catalog and exposed in `get_negotiation_status`.

## §3 specific checks

- Durability is source-supported; replay protection is confined to the elevator settlement tool (EL-04).
- A second ticket for the same lot/day is rejected, not silently paid.

## Findings raised here

- EL-02 (Medium)
- EL-04 (Low)
