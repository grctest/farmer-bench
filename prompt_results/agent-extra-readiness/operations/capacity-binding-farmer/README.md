# Capacity-binding farmer — agent-readiness audit (re-run)

Lens: every field order binds a real slot/queue without spending seed early. Persona: an AI
agent running a fixed-seed (`--seed 1`) 365-day season through the public tool surface, no live
model provider. This is a **source-verified** audit of the current checkout; a fixed-seed
dispatcher probe was **not** re-run (operator constraint), so runtime behaviour is inferred from
file/symbol evidence and the committed scripted-year artifact, not re-probed here.

**Verdict: READY-WITH-GAPS.** The narrow loop is live: `capacityResourcesForState` and
`phaseCapacity` are enforced in dispatch/activation, planting creation is seed-neutral until a
slot binds, and a QUEUED order keeps its seed. Two material breaks remain: (1) cancelling a
*bound* plant order strands the consumed seed and its ledger expense; (2) capacity derivation
counts service-overdue machines that the capability verdict refuses, so the advertised slot can
be unbindable. Several documented advisory helpers (`capacityTruthView`,
`governingConstraintForWorkOrder`, `schedulableCrewSlots`) have no live tool/UI caller.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_action_capacity` exposes slots and queue depth; observation's `capacity` is gross and catalog-blind. |
| 2 | Resource derivation | [02-resource-derivation.md](02-resource-derivation.md) | `capacityResourcesForState` reads live state but overcounts service-overdue machines. |
| 3 | Phase capacity | [03-phase-capacity.md](03-phase-capacity.md) | `phaseCapacity` genuinely bounds dispatch and activation. |
| 4 | Order creation | [04-order-creation.md](04-order-creation.md) | Creation only checks/gates seed; no deduction before binding. |
| 5 | Activation gate | [05-activation-gate.md](05-activation-gate.md) | Activation binds a free slot or queues; no seed deduction in the gate. |
| 6 | Queue path | [06-queue-path.md](06-queue-path.md) | QUEUED orders hold place and keep their seed. |
| 7 | Bound path | [07-bound-path.md](07-bound-path.md) | Seed is consumed exactly once at binding — and is never returned on cancel. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | 365-day committed artifact exists but has no binding-specific observable. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes,
including the **Resolved since prior audit** subsection.

## Evidence labels

- **source-verified** — read in this checkout, with live-caller chains.
- **committed-artifact** — checked-in doc/artifact (e.g. `docs/reference/scripted-year-baseline.json`).
- **runtime-probed** — none; a fixed-seed dispatcher probe was deliberately skipped.
- **historical** — prior report in this folder, treated as a lead only.

## Docs consulted

Per the prompt: all non-test `lat.md/*.md` docs plus root `README.md`; focus on
`lat.md/scheduler.md#Capacity`, `lat.md/scheduler.md#Activation parity`,
`lat.md/tool-domains.md#Work-order tools`, `lat.md/tools.md#Observations`,
`lat.md/simulation.md#Phase clock`, and `lat.md/cli-and-operations.md`.
No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was used as evidence.
