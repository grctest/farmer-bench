# Capacity-binding farmer — agent-readiness audit

Lens: every field order binds real slots or queues without spending seed early. Persona: an AI
agent creating planting/crop orders on a fixed-seed run through the public tool surface (no
live model provider).

**Verdict: READY-WITH-GAPS.** Capacity derivation, phase limits, machine/operator exclusivity
and the queue path are live, and seed is deducted only once an order is bound. Cancelling a
bound order before the field effect lands reverses neither the seed lot nor the ledger entry,
so the seed is stranded.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Capacity and order status are observable. |
| 2 | Resource derivation | [02-resource-derivation.md](02-resource-derivation.md) | `capacityResourcesForState` reads live fleet/crew. |
| 3 | Phase capacity | [03-phase-capacity.md](03-phase-capacity.md) | `phaseCapacity` is enforced in activation. |
| 4 | Order creation | [04-order-creation.md](04-order-creation.md) | Creation is seed-neutral until a slot binds. |
| 5 | Activation gate | [05-activation-gate.md](05-activation-gate.md) | Activation checks machine/operator/capacity. |
| 6 | Queue path | [06-queue-path.md](06-queue-path.md) | QUEUED orders keep their seed. |
| 7 | Bound path | [07-bound-path.md](07-bound-path.md) | Seed is consumed exactly once at binding. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | No cancellation-refund path or test. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
