# 02 — Foundation: org hierarchy, work orders, machinery seams

## What the docs require

- `lat.md/invariants.md` (`Foundation and extra`) says
  `assertDelegationState` validates the supervisor hierarchy plus task
  lifecycle, and `assertFoundationSeams` validates foundation seam enums and
  bounds.
- `lat.md/machinery-labor.md` (`Crew capacity caveat`, `Machinery wear`) says
  `FOREMAN_SPAN_OF_CONTROL` bounds direct reports, machine physics/sprayer/
  combine bounds constrain persisted settings, and factory options are
  resolved and rejected when unknown.
- `lat.md/scheduler.md` (`Work orders`) says work-order operations come from
  the closed `WORK_ORDER_OPERATIONS` vocabulary.

## Guards inspected

| Guard | Source | Behaviour |
|---|---|---|
| `assertOrgHierarchy` | `src/farmbench/engine/delegation.ts:149` | Rejects duplicate owner, self-manager, unknown manager, non-foreman manager, span-of-control overflow, and hierarchy cycles. |
| `assertDelegationState` | `src/farmbench/engine/state/invariants-extra.ts:732` | Calls `assertOrgHierarchy` and validates task statuses, progress/wasted hours, review state. |
| `assignReport` | `src/farmbench/engine/delegation.ts:233` | Tool-layer hierarchy mutation; returns `MANAGER_NOT_FOREMAN`, `SPAN_EXCEEDED`, `HIERARCHY_INVALID`, etc. |
| `assertWorkOrders` | `src/farmbench/engine/state/invariants.ts:1013` | Checks `WORK_ORDER_OPERATIONS`, field/machine/operator references, binding status, effect-data coupling, fertilizer reservation. |
| `assertMachineSeams` | `src/farmbench/engine/state/invariants-foundation.ts:279` | Bounds machine configure, combine settings, sprayer settings, fuel/tank and other seams. |
| `resolveFactoryOptions` | `src/farmbench/engine/machinery.ts:1346` | Throws `RangeError` for unknown factory option ids. |
| `assertHousingInvariants` | `src/farmbench/engine/housing.ts:727` | Housing capacity check (also covered in family 05). |

## Runtime probes (`runtime-probed`)

### Org hierarchy (`assertOrgHierarchy` and `assertStateInvariants`)

| Probe | Guard fired | Returned code / error | Verdict |
|---|---|---|---|
| Clean owner → foreman → hands hierarchy | `assertOrgHierarchy` | no throw | pass |
| Worker reports to self | `assertOrgHierarchy` | `TypeError: worker W-A manages itself` | rejected |
| Worker reports to unknown id `W-999` | `assertOrgHierarchy` | `TypeError: worker W-A has an unknown manager W-999` | rejected |
| Worker reports to a non-foreman hand | `assertOrgHierarchy` | `TypeError: manager W-B is not a supervisor` | rejected |
| Two foremen report to each other | `assertOrgHierarchy` | `TypeError: delegation hierarchy contains a cycle` | rejected |
| Foreman with 6 direct reports | `assertOrgHierarchy` | `TypeError: manager W-F exceeds span of control (6 > 5)` | rejected |
| Forged `W-owner` employed as a worker | `assertOrgHierarchy` | `TypeError: duplicate owner worker id W-owner` | rejected |
| Forged 11 field workers with explicit `W-owner` seams | `assertOrgHierarchy` | `TypeError: manager W-owner exceeds span of control (11 > 10)` | rejected |
| Forged 11 field workers with **no** worker seams | `assertOrgHierarchy` and the full hub | **no throw** | **accepted — F1** |
| Dispatcher `assign_report` to non-foreman | `assignReport` | `MANAGER_NOT_FOREMAN` | rejected |
| Dispatcher 6th `assign_report` to a foreman | `assignReport` | `SPAN_EXCEEDED` | rejected |
| Dispatcher 11th `hire_worker` | `hire_worker` handler | `HEADCOUNT_EXCEEDED` | rejected |

### Work orders and machinery

| Probe | Guard fired | Returned code / error | Verdict |
|---|---|---|---|
| `workOrders[0].operation = "nonsense"` | `assertWorkOrders` | `TypeError: work order WO-BAD has an invalid operation` | rejected |
| `combineSettings.fanRpm = 9999` | `assertFoundationSeams` | `TypeError: machine … has invalid foundation seams` | rejected |
| `configure.tyrePressureKpa = 999` | `assertFoundationSeams` | `TypeError: machine … has invalid foundation seams` | rejected |
| `configure.tenderCleanoutVerified = "yes"` | `assertFoundationSeams` | `TypeError: machine … has invalid foundation seams` | rejected |
| `resolveFactoryOptions(["does-not-exist"])` | `resolveFactoryOptions` | `RangeError: unknown factory option: does-not-exist` | rejected |

## Finding F1 — owner span can be exceeded via implicit reports

`assertOrgHierarchy` builds `rawReports` only from `workerSeams` entries with
a defined `managerId` (delegation.ts:170-194). A worker with no seam (or a
seam whose `managerId` is `undefined`) is skipped; `managerFor` later treats
that worker as reporting to the owner. The second loop (lines 203-218) checks
`node.directReports.length > spanFor(state, node.managerId)`, which compares a
worker's **own** direct-report count against its manager's span rather than
checking the manager's report count against the manager's span.

Reproduced result: a full `FarmState` with 11 employed workers and no
`workerSeams` passes both `assertOrgHierarchy` and `assertStateInvariants`.
The same state with explicit `managerId: 'W-owner'` seams throws
`manager W-owner exceeds span of control (11 > 10)`.

The tool boundary mitigates the live path: `hire_worker` refuses the 11th
employed worker with `HEADCOUNT_EXCEEDED`, and the dispatcher passes the hub
after every handler (dispatcher.ts:1658-1660). A forged or migrated persisted
snapshot can still survive the structural gate, which is exactly the failure
class this probe targets.

### Exact fix

In `src/farmbench/engine/delegation.ts#assertOrgHierarchy`:

1. Keep the raw-seam validation loop for dangling/self/non-supervising
   manager ids.
2. After it, compute effective reports for every employed non-owner worker
   using the same healing rule as `managerFor` (a missing or stale manager
   resolves to `ORG_OWNER_ID`), then enforce
   `effectiveReports.get(managerId).length <= spanFor(state, managerId)` for
   all managers including `ORG_OWNER_ID`.
3. Replace the node-loop check at lines 215-217 with a manager-side check:
   `directReports(state, node.managerId).length > spanFor(state, node.managerId)`
   (or remove it if the effective-report pass fully covers it).

Add a regression test alongside `tests/unit/engine/org-hierarchy-raw-seam.test.ts`
that builds 11 employed workers with no seams and expects a span error.

## Evidence

- `runtime-probed`: table rows above (seed `1` for dispatcher probes).
- `source-verified`: `delegation.ts:149-262`,
  `invariants-extra.ts:732-790`, `invariants.ts:1013-1175`,
  `invariants-foundation.ts:279-380`, `machinery.ts:1346-1356`.
- `doc-verified`: `lat.md/invariants.md`, `lat.md/machinery-labor.md`,
  `lat.md/scheduler.md`, `lat.md/state-model.md`.

## Post-implementation resolution

`assertOrgHierarchy` now enforces span over the effective reports of every
employed worker (including implicit owner reports), closing F1. Regression
case: `tests/unit/engine/org-hierarchy-raw-seam.test.ts`
(`implicit owner reports are span-checked without a seam`).
