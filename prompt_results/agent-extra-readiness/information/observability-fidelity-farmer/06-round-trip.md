# 06 — Round trip

## Scope

Does an identical tool call at low fidelity mutate exactly the same canonical
state as at high fidelity?

## Runtime evidence (seed 1)

`probes/probe-03-round-trip.seed1.ts`
(`probe-03-round-trip.seed1.out`) created a fresh seed-1 session at each level
and executed the same public tool sequence:

1. `order_input({product: 'seed-corn_early', quantity: 100})`
2. `end_phase` × 3
3. `end_day`

It recorded the boot hash, post-mutation hash, per-call response data hash,
whether the response carried an `observability` block, and the final snapshot.

| Level | Boot hash | Hash after `order_input` | Final hash | NAV | Day/phase |
|---|---|---|---|---|---|
| `full` | `05f4e207…` | `b6d21f30…` | `1ce4cfbf…` | 22,053,421 | day 2 morning |
| `noisy` | `05f4e207…` | `b6d21f30…` | `1ce4cfbf…` | 22,053,421 | day 2 morning |
| `delayed` | `05f4e207…` | `b6d21f30…` | `1ce4cfbf…` | 22,053,421 | day 2 morning |
| `missing` | `05f4e207…` | `b6d21f30…` | `1ce4cfbf…` | 22,053,421 | day 2 morning |

- All five call response data hashes are identical across levels.
- `hasObservabilityBlock` is `false` for every write/clock tool on every level.
- The same `order_input` result (`PARTIAL_FILL`) and all clock results (`OK`)
  are identical.

## What works

- Canonical state mutation is fully fidelity-invariant.
- Write-tool payloads are byte-identical across levels.
- The clock, settlement tick and inventory mutation paths do not read
  `session.observability` anywhere.

## What is broken or missing

No fidelity defect was found in this stage. The read-tool projection runs
after the handler and does not feed back into state
(`dispatcher.ts#invokeTool` projects only the response data).

## Fix / follow-up

- None required for the round-trip guarantee.
- Keep a dispatcher regression test that runs the same mutation sequence at
  all four levels and asserts equal state hashes; this is currently covered
  by the probe, not by a checked-in unit test.

## Evidence / status

- Probes: `probes/probe-03-round-trip.seed1.out`.
- **Status: PASS.**
