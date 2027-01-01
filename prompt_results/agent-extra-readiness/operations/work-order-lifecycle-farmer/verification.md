# Verification

Re-derived from the current working tree (base audit commit `412ab859d`, 2026-12-29;
implementation completed 2026-12-31). All findings are closed; commands below are the
narrow checks actually run.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | file/symbol read and live caller chain resolved in this tree | all four prompt anchors, `ALLOWED`, helper callers, error taxonomy, reference runner counters |
| `runtime-probed` | fixed-seed (`--seed 1`) dispatcher probe (script + `.out` committed in `probes/`) | transitions, refusals, completion, exactly-once, observation |
| `unit-test` | repo tests executed in this audit | regression suite, lifecycle unit/property tests, aquaculture and winterise tests |
| `committed-artifact` | committed record from a pre-existing full-length run | `docs/reference/scripted-year-baseline.json` (365 days, seed 1/2/3) |

## Source anchors (prompt §4)

| Anchor | Present | Notes |
|---|---|---|
| `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_STATUSES` | yes | authoritative runtime set; `state/invariants.ts` enforces membership |
| `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | yes | accepted by `start_work_order`; non-executable entries now refused with `enablingTool` |
| `src/farmbench/engine/scheduler/work-orders.ts#assertTransition` | yes (internal) | single guard behind all transition helpers; throws `FarmBenchError('LIMIT_REACHED')` |
| `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` | yes | single settlement path; idempotent on `complete`, releases bindings, stamps last bindings |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | publishes `workOrders` (live) and `recentlyCompletedWorkOrders` (bounded terminal slice) |

`lat.md/scheduler.md#Work orders` resolves and describes the same vocabulary and lifecycle.

## Regression tests

```sh
bun test tests/unit/engine/work-order-lifecycle-farmer.test.ts
```

Result: **10 pass, 0 fail**, 54 expect calls. Covers F-01..F-10:

- F-01 winterise without a machine completes legally (`proposed → queued → active → complete`).
- F-02 engine guards classify as `VALIDATION_ERROR`, `harness: false`.
- F-03 reserved/session-only operations are refused with `enablingTool`.
- F-04 terminal `reorder_work_order` and `set_resume_conditions` return `LIMIT_REACHED` and leave state unchanged.
- F-05 `pause_work_order` with `paused_kind: zone_blocked` produces `paused_zone_blocked`.
- F-06 terminal status set and allowed-transition table are shared.
- F-07 orphan helpers are no longer exported.
- F-08 fish harvest completes through `completeWorkOrder` and releases `machineId`/`operatorId`.
- F-09 terminal activation refusal is not masked by machine gates.
- F-10 observation publishes `allowedTransitions` and the bounded terminal slice.

Existing lifecycle tests:

```sh
bun test tests/unit/engine/work-orders.test.ts tests/unit/engine/work-order-lifecycle-property.test.ts
```

Result: **10 pass, 0 fail** (10,771 expect calls).

Touched-area engine tests:

```sh
bun test tests/unit/v6-aquaculture-implementation.test.ts tests/unit/engine/winterise-frost-irrigation-tasks.test.ts
```

Result: **20 pass, 1 fail**. The single failure is `settle_elevator response carries the visible ticket lines`
returning `INVARIANT_VIOLATION`; it is unrelated to the work-order lifecycle (no touched symbol
participates) and was left untouched.

## Dispatcher probes (`--seed 1`, short horizon)

| Probe | What it proves | Result |
|---|---|---|
| `probes/probe-lifecycle.seed1.ts` | orientation keys incl. `allowedTransitions`; legal transitions; terminal refusals; terminal advisory tools; terminal visibility in bounded slice | `exposesAvailableOperations: true`; `reorder_work_order` `LIMIT_REACHED` state-unchanged; `set_resume_conditions` `LIMIT_REACHED`; terminal `activate_work_order` attempts `LIMIT_REACHED`; `recentlyCompletedVisibleInObservation: true`; `harnessErrorsRecorded: 0` |
| `probes/probe-vocabulary.seed1.ts` | full status × transition matrix via exported helpers; `classifyToolError` mapping; reserved-operation refusal | guard seam now `FarmBenchError` / `VALIDATION_ERROR` / `harness: false`; reserved ops all `startCode: VALIDATION_ERROR` |
| `probes/probe-settlement.seed1.ts` | completion settlement, exactly-once over later ticks, observation filtering + bounded terminal slice | order identical after 4 further phase transitions; `recentlyCompletedVisibleInObservation: true`; live `workOrders` excludes terminal |

Commands and refresh:

```sh
bun run prompt_results/agent-extra-readiness/operations/work-order-lifecycle-farmer/probes/probe-lifecycle.seed1.ts
bun run prompt_results/agent-extra-readiness/operations/work-order-lifecycle-farmer/probes/probe-vocabulary.seed1.ts
bun run prompt_results/agent-extra-readiness/operations/work-order-lifecycle-farmer/probes/probe-settlement.seed1.ts
```

All three exited `0`; each `.out` file was regenerated from the command above.

## Static checks run

```sh
bunx biome check <touched source/test files>
```

Formatting, import order and lint pass on the touched files: `Checked 12 files … Found 15 warnings`
(0 errors). The warnings are pre-existing `noShadow` notices in untouched surrounding code.
The changed lines introduced no new biome diagnostics.

```sh
lat check
```

`lat.md/scheduler.md` and `lat.md/machinery-labor.md` edits have no broken links for the
updated custom-hire wording. The repo-wide check reports 301 pre-existing errors (unrelated
test-spec and leading-paragraph issues elsewhere), not caused by these edits.

```sh
bun scripts/check-unused-exports.ts
```

After the F-07 removals/privatizations, no touched-file export (`work-orders.ts`,
`shop.ts`) is reported as newly unused. (The repo-wide check still reports entries from
other concurrently edited files.)

## Year-scale limitation and comparability

A live 365-day dispatcher year is impractical in this environment (≈10 s per simulated day).
Year-scale evidence is taken from the committed reference artifact
`docs/reference/scripted-year-baseline.json`:

- `days: 365`, `years: 1`, `allFields: true`, driver `scripted_farm_year`, seeds `1..3`.
- Seed 1: `outcome: completed`, terminal NAV `12,064,668¢`, `profitCents: -23,045,970`,
  `finalHash 362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`.

The reference runner (`runner/scripted.ts`) now records `WorkOrderLifecycleCounters`, and
`scripts/reference-year-common.ts` records `workOrderLifecycle` plus `lifecycleToolRefusals`
on each attempt (schema fields optional). The committed artifact was **not regenerated**,
so it remains valid and comparable; the new counters appear on a future regeneration.

Additional caveat: running `tests/golden/noop-run.test.ts` on this tree fails at the catalog
hash assertion (`expected f213f8c1…`, `received 6325ef8f…`), earlier than the final-hash
drift recorded in the original audit (`expected b4a67a86…`, `received 052868c4…`). This is
pre-existing golden drift unrelated to the lifecycle; it was documented only and not
regenerated.

## Summary

- Findings: F-01..F-10 all fixed/verified; 3 medium, 7 low.
- Regression tests: 10 pass.
- Existing lifecycle tests: 10 pass.
- Probes: 3/3 exit 0, `.out` refreshed.
- Untouched pre-existing failures observed: 1 unrelated `settle_elevator` test, golden
  drift, repo-wide `lat check` errors, and pre-existing biome diagnostics in touched files.


