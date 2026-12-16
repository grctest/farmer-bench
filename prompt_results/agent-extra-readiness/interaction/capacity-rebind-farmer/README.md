# Capacity rebind - agent-readiness audit

Lens: buying machines or hiring crew actually rebinds dispatch slots.
Persona: an AI agent on a fixed-seed (`--seed 1`) season measures capacity,
buys a machine or hires a hand through tools, then re-reads capacity and watches
how many orders dispatch in the same phase window.

**Verdict: READY.** Capacity is recomputed from live state on every tick and
every dispatcher call; there is no session-frozen resource snapshot.
`DEFAULT_CAPACITY_RESOURCES` is a fallback for callers with no state, not a
floor. Remaining gaps are disclosure-level (which asset contributes which slot)
and a caller-pinnable overhead reserve.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_action_capacity` publishes slots and reserve. |
| 2 | Baseline capacity | [02-baseline-capacity.md](02-baseline-capacity.md) | Derived from payroll and the serviceable fleet. |
| 3 | Phase capacity | [03-phase-capacity.md](03-phase-capacity.md) | Hours = window × resources, recomputed per phase. |
| 4 | Capacity purchase | [04-capacity-purchase.md](04-capacity-purchase.md) | Purchases persist to the fleet/roster `capacityResourcesForState` reads. |
| 5 | Rebinding | [05-rebinding.md](05-rebinding.md) | No snapshot: each tick/call re-derives. |
| 6 | Default fallback | [06-default-fallback.md](06-default-fallback.md) | `base` supplies only unset fields. |
| 7 | Throughput check | [07-throughput-check.md](07-throughput-check.md) | Slots gate binding in `availableSlotsFor`. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Capacity is observable; no before/after artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
