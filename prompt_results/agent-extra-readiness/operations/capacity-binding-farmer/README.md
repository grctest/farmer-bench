# Capacity-binding farmer — readiness audit index

Scope: one narrow systems lens — **does every field order bind a real scheduler slot or queue without spending seed early?** The audit runs fixed-seed `--seed 1` seasons through the public dispatcher, watches seed inventory/cash at creation versus activation, checks the reported capacity against live state, and follows a QUEUED order through promotion and settlement. It does not audit broad profitability, nutrient/market tech trees, home life, or succession.

## Probe setup

All observed results below were produced by actually running the repository through its public tool surface with `bun` (the project declares Bun ≥ 1.3.14). The workspace `bun` on `PATH` is broken, so every command was prefixed with `export PATH="/workspace/.tools:$PATH"` (verified `bun 1.4.4`). All probes used `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-04`. No live model provider was invoked. No `src/`, `tests/`, or `lat.md/` file was edited. Probe scripts and their compact `--seed 1` outputs are in [probes/](probes/).

Environment verification and probes actually executed:

| Probe | Command (all with `PATH`/`FARMBENCH_DATA_DIR` exports above) | Observed result |
|---|---|---|
| Env check | `bun run farmbench smoke --seed 1` | exit 0, `smoke_completed`, `phasesAdvanced: 4` |
| Opening state | `bun probes/probe-opening.ts` | 1 field, 10 machines, 0 hired hands, `crew:1 machines:10 trucks:1`; observation exposes `capacity {machineSlots:10, crewSlots:1}` |
| Resource derivation | `bun probes/probe-opening.ts`, `probe-binding.ts` | `get_action_capacity` reports `machines:10, schedulableCrew:1`, matching `capacityResourcesForState` |
| Tool exposure | `bun probes/probe-orientation.ts` | `get_action_capacity`, `plant_field`, `activate_work_order` all provider-visible; binding args (`machine_id`, `operator`, `seed_units`, `frostOverride`) present in the 479-key fallback schema |
| Bound order | `bun probes/probe-binding.ts` | `plant_field` → `OK`, WO-001 `active`, seed `400000→240000` (−160000) |
| **Queued order** | `bun probes/probe-binding.ts` | `plant_field` → `QUEUED` (`OPERATOR_BUSY`), WO-002 `status:queued`, seed `240000→80000` (**−160000 before any slot**) |
| Ledger proof | `bun probes/probe-seed-postings.ts` | two identical `Crop seed use corn` ledger postings (144000c each): one for the active order, one for the queued order |
| Provisional + cancel | `bun probes/probe-provisional-cancel.ts` | queued order debits 48334c cash; `cancel_work_order` refunds **0** |
| No-args planting | `bun probes/probe-noargs.ts` | no `machine_id`/`operator` → `OK`, `active`, auto-bound `chisel_plow_12ft`, 48334c charged — contradicts the tool's own description |
| Queue settlement | `bun probes/probe-settlement.ts` | WO-002 promoted to `active` on day 1, both orders `complete`, **0** seed spent during settlement (charged once at creation); queue depth observable (`queued:1`) |
| Round-limit closure | `bun probes/probe-round-limit.ts` | envelope `workOrderStatus:'queued'` / `queuedReason:'MACHINE_BUSY'`, but persisted WO-002 `active` on `chisel_plow_12ft` inside the same call; `stateHash` matches, clock advanced to afternoon |
| Fixed-seed year (no-op) | `bun run farmbench run --seed 1` | 1460 steps, `navCents: 19359296`, terminal hash `8a648f99…` |
| Fixed-seed year (binding) | `bun probes/probe-year.ts` | 1464 ticks to year 2, 2 work orders both `complete`, queued orders remaining `[]` — the queue is live |

Probe artifacts were kept small: nine scripts and nine compact JSON outputs (≤3 KB each) under `probes/`.

## Stage documents

1. [Orientation](01-orientation.md) — can the agent see machine/labor capacity and enabling tools before it acts?
2. [Resource derivation](02-resource-derivation.md) — does `capacityResourcesForState` reflect live slots?
3. [Phase capacity](03-phase-capacity.md) — is `phaseCapacity` the applied per-phase limit?
4. [Order creation](04-order-creation.md) — does `createPlantingWorkOrder` register intent without consuming seed?
5. [Activation gate](05-activation-gate.md) — does `maybeActivateCropWorkOrder` activate only when a slot is bound?
6. [Queue path](06-queue-path.md) — does a QUEUED order hold its place without spending seed?
7. [Bound path](07-bound-path.md) — does an activated order deduct seed exactly once at the right moment?
8. [Evidence and settlement](08-evidence-and-settlement.md) — does a fixed-seed 365-day year produce observable, correct binding evidence?

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list and exact fixes. Top three:

1. **High** — `createPlantingWorkOrder:763` admits `QUEUED` into the seed-charge path: a slotless order spends seed at creation and cancellation never refunds it.
2. **Medium** — `plant_field`'s own description (`field-work.ts:154`) says omitting `machine_id`/`operator` leaves an unrunnable proposal; the code auto-binds or queues and charges seed instead.
3. **Medium** — at the morning round limit, `invokeTool` closes the phase (running a scheduler tick) *after* the handler builds its result, so the envelope reports `workOrderStatus:'queued'` while the committed order is already `active`.

## Documentation grounding

Design intent read: every non-test `lat.md/*.md` file (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) plus the root `README.md`. Primary anchors: `lat.md/scheduler.md#Capacity`, `lat.md/scheduler.md#Crew capacity caveat`, `lat.md/tool-domains.md#Work-order tools`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/tools.md#Observations`, `lat.md/simulation.md#Phase clock`, `lat.md/runner-internals.md#Phase control and reflection`, `lat.md/machinery-labor.md#Labor`, `lat.md/crops.md#Crop development`, `lat.md/agent-readiness.md#Final remediation pass (current implemented state)`. The `lat.md/scheduler.md#Capacity` guarantee — "crop-work tools bind a runnable machine/operator or queue work rather than charging a `proposed` order that never runs" — is the contract this audit tests.
