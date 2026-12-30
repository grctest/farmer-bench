# Verification

Re-derived on 2026-12-29 from commit `412ab859d` (the working tree's `src/` and `lat.md/`).

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | file/symbol read and live caller chain resolved in this tree | all four prompt anchors, `ALLOWED`, helper callers, error taxonomy |
| `runtime-probed` | fixed-seed `--seed 1` dispatcher probe (script + `.out` committed in `probes/`) | transitions, refusals, completion, exactly-once |
| `unit-test` | repo tests executed in this audit | `tests/unit/engine/work-orders.test.ts`, `tests/unit/engine/work-order-lifecycle-property.test.ts` (both pass) |
| `committed-artifact` | committed record from a pre-existing full-length run | `docs/reference/scripted-year-baseline.json` (365 days, seed 1/2/3) |

## Source anchors (prompt §4)

| Anchor | Present | Exported | Live callers |
|---|---|---|---|
| `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_STATUSES` (L127) | yes | yes | `state/invariants.ts:1015`, `public/engine.ts:956`, `public/engine-operations.ts:203`, `api-manifest.json` |
| `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` (L71) | yes | yes | `tools/registry-work-orders.ts:936`, `state/invariants.ts:1018`, `observe-views.ts:7232` |
| `src/farmbench/engine/scheduler/work-orders.ts#assertTransition` (L1861, internal) | yes | no | `reserveWorkOrder`, `activateWorkOrder`, `activateManualWorkOrder`, `queueWorkOrder`, `pauseWorkOrder`, `cancelWorkOrder`, `failWorkOrder`, `completeWorkOrder` |
| `src/farmbench/engine/scheduler/work-orders.ts#completeWorkOrder` (L1565) | yes | yes | `advanceWorkOrder` L1218/L1364, `herd-work.ts:459`, `registry/scheduler.ts` (verify), completion property test |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | dispatcher `get_observation`, runner, API |

`lat.md/scheduler.md#Work orders` resolves and describes the same vocabulary and lifecycle.

## Dispatcher probes (`--seed 1`, short horizon)

| Probe | What it proves | Result |
|---|---|---|
| `probes/probe-lifecycle.seed1.ts` | orientation keys; proposed/active/terminal transitions; terminal rebinding attempts; invalid operation | `harness` false everywhere, state hash unchanged on every refusal, `harnessErrorsRecorded: 0`, order stays `complete` / `cancelled` |
| `probes/probe-vocabulary.seed1.ts` | full 10-status × 11-transition matrix via exported helpers; `classifyToolError` mapping; vocabulary size | matrix matches `ALLOWED`; `TypeError` guards map to `HARNESS_ERROR`; `WORK_ORDER_OPERATIONS` has 26 entries |
| `probes/probe-settlement.seed1.ts` | completion state change, binding release, exactly-once over later ticks, observation filter | order identical after 4 further phase transitions; `WORK_ORDER_COMPLETE` notice emitted; terminal filtered from `get_observation` |

Commands:

```sh
bun run prompt_results/agent-extra-readiness/operations/work-order-lifecycle-farmer/probes/probe-lifecycle.seed1.ts
bun run prompt_results/agent-extra-readiness/operations/work-order-lifecycle-farmer/probes/probe-vocabulary.seed1.ts
bun run prompt_results/agent-extra-readiness/operations/work-order-lifecycle-farmer/probes/probe-settlement.seed1.ts
bun test tests/unit/engine/work-orders.test.ts tests/unit/engine/work-order-lifecycle-property.test.ts
```

## Year-scale limitation

A live 365-day dispatcher year is impractical in this environment (≈10 s per simulated day → ≈1 h per seed before tool rounds). This audit therefore does **not** claim a fresh 365-day live probe.

Year-scale evidence is taken from the committed reference artifact `docs/reference/scripted-year-baseline.json`:

- `days: 365`, `years: 1`, `allFields: true`, driver `scripted_farm_year`, seeds `1..3`.
- Seed 1: `outcome: completed`, terminal NAV `12,064,668¢`, `profitCents: -23,045,970`, `finalHash 362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`.
- Its driver (`src/farmbench/runner/lifecycle-drivers.ts:1491`) calls `activate_work_order` through the dispatcher, so the lifecycle runs at year scale; the artifact records outcome/NAV/hash only and does not assert per-order transition legality.

Additional caveat: the committed no-op golden hash (`tests/golden/noop-run.test.ts`, 24 ticks) does **not** reproduce on this tree (`expected b4a67a86…`, `received 052868c4…`). That is a pre-existing golden drift unrelated to this audit; it weakens the "committed deterministic replay artifact" evidence class but does not touch the lifecycle findings above.

## Summary

- Anchors checked: 5; missing: 0.
- Transition edges probed: 10 statuses × 11 operations; all agree with `ALLOWED` (`work-orders.ts:578`).
- Domain refusals observed: `LIMIT_REACHED`, `VALIDATION_ERROR`, `MACHINE_OUT_OF_SERVICE`, `NO_CAPABLE_EQUIPMENT`; all `harness: false`.
- Latent harness-fault seam confirmed at engine level: 3 `TypeError` guards → `HARNESS_ERROR` (see `findings-and-fixes.md` F-02).

