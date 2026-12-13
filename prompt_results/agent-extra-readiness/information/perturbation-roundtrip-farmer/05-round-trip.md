# Stage 5 — Round trip

At `--seed 1`, do baseline and `renamed` produce identical state transitions?

## Source-level answer

For identical canonical call sequences, **yes**: the dispatcher receives the same canonical
calls after translation, and no perturbation value is read by handlers or engine systems
(`ToolInvocationContext`, `tools/registry-types.ts:45-54`, has no perturbation field;
`ToolSession` carries no perturbation in `runner/dispatcher.ts`). Run provenance is stored
out of band under a non-enumerable key (`runner/run-provenance.ts:76`, `137-154`), so the
canonical hash is unchanged on the CLI scripted path.

## Why the probe cannot show it

The prompt asks to run `run --seed 1 --perturbation renamed` against baseline and diff
canonical hashes with `get_field_status`, `get_work_orders`, `get_observation`.

- The default driver is `noop_loop` (`cli/commands/run.ts:190`). It runs only
  `end_phase`/`end_day` through the dispatcher; the perturbation is not attached to the
  session (`runner/dispatcher-scripted.ts:91-96`). Baseline and renamed therefore execute
  the same calls and should have the same `finalHash`; the returned
  `perturbationProfile` label differs but is not part of the hash.
- With `--driver scripted_farm_year`, `--perturbation` is dropped
  (`cli/commands/run.ts:292-307`), so the two runs are literally identical.
- `get_field_status`/`get_work_orders`/`get_observation` are only reachable in a
  dispatcher-driven agent run; the noop loop never calls them, so the requested comparison
  cannot be made.

Therefore the probe demonstrates at most that the label does not change the hash - a
useful invariance result - but it does **not** exercise the renamed call path, and it
cannot detect a translation defect.

## What would be needed

A scripted dispatcher probe that feeds aliased call names through the same
translation step used by the provider loop (or a direct test that translates a recorded
alias batch, dispatches it, and compares `stateHash` with the baseline batch). The
translation function is pure and already unit-tested for `plant_field_v2`
(`tests/unit/runner/agent-surface.test.ts:230-235`).

**Runtime not re-probed.**
