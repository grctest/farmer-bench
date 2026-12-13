# Path: delegation and capacity

Scope: whether delegation can execute work that capacity would refuse. Docs:
`lat.md/scheduler.md#Capacity`, `#Supervisor hierarchy`.

## `delegateWorkOrder`

`src/farmbench/engine/delegation.ts:686-779`:

- the manager must be a supervisor (`:697-699`),
- the order must exist and be `queued` or `proposed` (`:700-707`),
- the worker must be employed (`:708-711`),
- an already-bound order is a no-op success (`:712-714`),
- an exhausted, injured or ill worker is refused with `OPERATOR_EXHAUSTED`
  (`:715-721`),
- a foreman may only delegate allowlisted operations (`:722-724`),
- spend authority is checked for both manager and worker
  (`:725-731`, `APPROVAL_REQUIRED`),
- an optional qualification callback can refuse with `OPERATOR_NOT_QUALIFIED`
  (`:732-737`),
- it then binds `operatorId` (and queues a proposed order) and logs the action
  (`:738-778`).

It does not progress the order, consume fuel, apply effects or complete work.
The lat doc confirms: "the scheduler still owns progress, fuel and wear" and
"auto-dispatch prefers the delegated hand while they stay free and qualified"
(`lat.md/scheduler.md#Supervisor hierarchy`). The scheduler's operator gate
(`src/farmbench/engine/scheduler/index.ts:281-340`) re-checks availability,
daily cap, skill, specialty and spend authority at dispatch.

## Assessment

PASS for objective 4: delegation hands over a binding, not a completed job, and
capacity is re-checked by the scheduler. The residual risk is F1 (unset spend
limit is unlimited), not hidden execution.

Runtime behaviour not re-probed.
