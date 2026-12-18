# Verification log - contractor-only capacity-guard farmer

Environment: Bun 1.4.5 (package pins 1.3.14), Linux x64, current tree. No source,
test, catalog, config or `lat.md` file was modified; the report folder is the only
write inside the project.

## Runtime probes (play CLI, seed 1)

Commands were run as:

```
bun src/farmbench/cli.ts play --seed 1 --commands '["<command>", ...]'
```

| Probe | Observed |
|---|---|
| `get_action_capacity` at opening | crew 1, machines 10, trucks 1, schedulableCrew 1, available crew hours 5.66 |
| `get_contractor_market` (no args) | 8 weeks, per-service pool/booked/remaining/quote/availableCrewDays |
| `get_contractor_market {service:'spraying'}` | `VALIDATION_ERROR` additional properties |
| `get_contractor_rate {service:'combine_harvest'}` | `VALIDATION_ERROR` additional properties |
| `get_reputation {counterpartyId:'contractor'}` | score 50, band neutral |
| booked spraying hire day 10 | booking id, 4 crew days, 900c/acre, 36,000c locked, 9,000c penalty |
| `get_action_capacity` after booking | identical to opening |
| cancel that booking | penalty 9,000c (25%), item removed |
| `get_reputation` after hire+cancel | score 49 |
| immediate till on F-001 | OK, 103,600c, 2,590c/acre, no wear/fuel, null machine/operator |
| `get_work_orders` | `WO-001-C` complete, null machine/operator |
| booked plant hire day 2 | 4 crew days, 3,270c/acre, 130,800c locked, week 0 at 88.46% |
| `plant_field` with booking id | refused `BOOKING_WINDOW_CLOSED`, then `COLD_SEEDBED_ZERO_YIELD` |
| `end_day` in morning | refused `NOT_IN_REFLECTION` (use `advance_one_day` or four `end_phase`) |

## Source read (not executed)

`contractor-capacity.ts`, `tools/registry/machinery/hire-contractor.ts`,
`tools/registry/machinery.ts` (cancel), `tools/registry/markets.ts`
(get_contractor_rate), `engine/scheduler/capacity.ts`,
`engine/coop-system.ts` (settle due bookings / forfeiture),
`engine/reputation.ts`, `engine/community.ts`, `engine/crop-completion.ts`,
`engine/crop-operations.ts`, `tools/registry-work-order-planting.ts`,
`tools/registry/field-work.ts`, `tools/input-schema-fallbacks.ts`,
`engine/state/invariants.ts#assertWorkOrders`.

## Not run (forbidden or too heavy)

- `bun test`, golden tests, coverage, `check` chain, benchmark scripts.
- A full fixed-seed contractor-only season (hours of simulation) - so quote
  viability over a whole season is **not** claimed.
- A zero-machinery session (selling the opening fleet) - the planting dead end
  is source-verified, runtime not fully re-probed.

## Limitations

- Play sessions are one process each; a booking made in one session does not
  carry to the next, so booking and cancellation were replayed together in one
  session.
- `end_day` is only valid in reflection; multi-phase probes would need four
  `end_phase` calls or `advance_one_day`.
