# Work-order-lifecycle farmer audit

Narrow lens: status transitions are legal and terminal orders cannot be rebound - is the work-order lifecycle live, observable and correct through the public tool surface and the 365-day season?

- Prompt: `prompts/extra-prompts/operations/03-work-order-lifecycle-farmer.md`
- Declared setup for the persona walk: seed `1`, ruleset `realism_v1`, standard diversified opening, one 365-day horizon; the persona creates orders, drives statuses, and attempts illegal transitions and rebinding of completed/cancelled orders.
- Runtime: **not re-probed** (source-only batch; no dispatcher probe executed).
- Design docs read: `lat.md/scheduler.md#Work orders`, `lat.md/simulation.md#Tick ordering`, `lat.md/simulation.md#Farm state and invariants`, `lat.md/architecture.md#Rulesets and comparability`, `README.md`.

## Overall verdict: **Lifecycle is real; the transition authority is not universal**

`WORK_ORDER_STATUSES` and `WORK_ORDER_OPERATIONS` are the typed runtime vocabulary, `assertTransition` is a clean domain error (the suspected `TypeError` seam is **refuted** - it throws `FarmBenchError('LIMIT_REACHED')`), and terminal orders cannot be rebound to a new field or operation through any tool I could find. The real gap is the opposite of the suspicion: several engine/tool paths write terminal or queued status **directly**, bypassing `assertTransition` and `completeWorkOrder`, so completion is not the single settlement path and terminal status is not strictly immutable. A second, smaller gap is that `activate_work_order` cannot resume a `paused_zone_blocked` order even though it advertises resume and `resume_work_order` can.

### Technical result

- Status vocabulary is the authoritative set (invariants + types): **verified**.
- Operation vocabulary is the compile-time authority; runtime check in `start_work_order` + invariants: **verified**.
- Legal transitions move along `ALLOWED` for the helper-based paths: **verified**.
- Illegal transitions via `assertTransition` are domain errors (`LIMIT_REACHED`): **verified**.
- Terminal rebinding to a new field/operation: **no path found**.
- Direct status writes outside the lifecycle authority: **defect** (`FB-03-01`).
- `completeWorkOrder` as the single completion path: **false** (`FB-03-01`).
- `activate_work_order` resume parity: **gap** (`FB-03-02`).
- TypeError-based guards: latent harness-fault risk, currently guarded (`FB-03-03`).
- Terminal immutability under `reorder_work_order`: **not enforced** (`FB-03-04`).
- Orientation: status visible, legal next steps not published (`FB-03-05`).

### Economic result

Not a profitability audit. The bypasses are integrity seams (audit trail, binding release, settlement idempotency), not measured cash losses.

## Stage index

1. [Orientation](stage-1-orientation.md)
2. [Status vocabulary](stage-2-status-vocabulary.md)
3. [Operation vocabulary](stage-3-operation-vocabulary.md)
4. [Legal transitions](stage-4-legal-transitions.md)
5. [Illegal transitions](stage-5-illegal-transitions.md)
6. [Terminal rebinding](stage-6-terminal-rebinding.md)
7. [Completion](stage-7-completion.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

Finding counts: Critical 0 · High 0 · Medium 1 · Low 4.
