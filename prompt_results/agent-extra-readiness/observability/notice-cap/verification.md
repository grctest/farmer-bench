# Verification and evidence trail

## Scope of this run

Source-only audit. Per `prompt_results/_rerun/RULES.md` no app run, dispatcher
probe, live model provider, test suite or full check chain was executed, and no
source, test, catalog, config or `lat.md/` file was modified. Runtime behaviour
is marked **not re-probed** and no runtime claim is presented as observed.

## Docs read

Non-test knowledge graph only: `README.md`; `lat.md/core-primitives.md`,
`lat.md/tools.md`, `lat.md/runner-internals.md`,
`lat.md/design-decisions.md`, `lat.md/state-model.md` as needed.
`lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were not read.

## Source evidence

Read/search only (grep/rg, sed): `core/ids.ts`, `core/canonical.ts`,
`engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`,
`engine/machinery.ts`, `engine/tick.ts`, `engine/state/record-state.ts`,
`engine/state/invariants.ts`, `engine/state/invariants-notice-dedup.ts`,
`providers/prompt.ts`, `tools/registry/observe.ts`, `tools/registry.ts`,
`tools/registry-types.ts`, `runner/dispatcher.ts`, plus the notice-related
tests searched under `tests/`.

No source file was edited. The only writes are the markdown files in this
folder and the `DONE` line in `prompt_results/_rerun/completed.log`.

## Runtime limitations

- No `--seed 1` notice-burst probe was run (batch rule), so burst behaviour is
  traced from source, not observed.
- No test was executed; cited tests were read for their assertions only.
- No Input/output error (EIO) was encountered on the workspace mount.
