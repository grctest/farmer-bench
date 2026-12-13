# Capacity-binding farmer audit

Narrow lens: every field order binds real slots or queues without spending seed early - is capacity binding live, observable and correct?

- Prompt: `prompts/extra-prompts/operations/04-capacity-binding-farmer.md`
- Declared setup for the persona walk: seed `1`, ruleset `realism_v1`, standard diversified opening, one 365-day horizon; the persona creates planting/crop orders, checks slot vs queue, and watches seed inventory at creation vs activation.
- Runtime: **not re-probed** (source-only batch; no dispatcher probe executed).
- Design docs read: `lat.md/scheduler.md#Capacity`, `lat.md/tool-domains.md#Work-order tools`, `lat.md/scheduler.md#Work orders`, `lat.md/simulation.md#Tick ordering`, `README.md`.

## Overall verdict: **Binding is real and seed is not spent early**

The suspected seam - a QUEUED order spending seed before a slot exists - is **not present** in current source. The planting tool consumes seed only when the activation result is actually bound (`active`/`reserved`), marks the order `seedSettled`, and the scheduler settles seed only when it binds a queued order, with a persisted work-order-id guard against double consumption. Capacity is derived from live state (headcount, serviceable fleet, trucks, lights, fatigue) and the phase hour budget is genuinely passed into dispatch.

The gaps are parity and edge details: the tool-side capacity set omits the equipment catalog that the tick-side set uses; the activation tool does not enforce truck-fleet slots (only same-truck double booking); phase window hours disagree with the uniform tick cadence; and seed spent at binding is not reversed if a bound order is cancelled before any work.

### Technical result

- `capacityResourcesForState` live callers reflect real state: **verified** (one catalog-parity gap, `FB-04-01`).
- `phaseCapacity` is the applied per-phase limit: **verified** (hour model caveat, `FB-04-03`).
- `createPlantingWorkOrder` is seed-neutral: **verified**.
- `maybeActivateCropWorkOrder` activates only when bound, else queues: **verified**.
- QUEUED order holds place without seed: **verified**.
- Bound order deducts seed exactly once: **verified** (`consumeSeedInventoryForPlantOrder` persisted guard + `seedSettled` + scheduler skip).
- Truck slots at activation: **not enforced** (`FB-04-02`).
- Seed refund on bound-then-cancelled order: **none** (`FB-04-04`).

### Economic result

Not a profitability audit. `FB-04-04` is the only finding with a direct cash/inventory consequence (stranded seed on cancellation).

## Stage index

1. [Orientation](stage-1-orientation.md)
2. [Resource derivation](stage-2-resource-derivation.md)
3. [Phase capacity](stage-3-phase-capacity.md)
4. [Order creation](stage-4-order-creation.md)
5. [Activation gate](stage-5-activation-gate.md)
6. [Queue path](stage-6-queue-path.md)
7. [Bound path](stage-7-bound-path.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

Finding counts: Critical 0 · High 0 · Medium 0 · Low 4.
