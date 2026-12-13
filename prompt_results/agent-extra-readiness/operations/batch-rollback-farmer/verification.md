# Verification

## What was done

- Read `lat.md/runner-internals.md#Session snapshots and perturbation`, `lat.md/tools.md#Dispatcher sessions`, `lat.md/scheduler.md#Carry-over and resume` and the root `README.md`.
- Traced `invokeBatch` -> `invokeToolInternal` -> `invokeToolCore` -> `snapshotSessionMutable` / `restoreSessionMutable`, plus their live callers (`providers/session.ts`, `play.ts`, `human-baseline.ts`, `ops-runner.ts`).
- Enumerated `SessionMutableSnapshot` against `ToolSession` and `GridFieldEntry` member by member.
- Inspected carry-over and work-order writers for in-place state mutation.

## What was not done (batch rules)

- No dispatcher or `--seed 1` runtime probe; no app run; no live model provider. Runtime behaviour is **not re-probed**.
- No full test suite or check chain was executed.
- No source, test, catalog, config or `lat.md` file was modified; writes are confined to this target folder.

## Environment

- No mount EIO was observed on the paths read for this prompt.

## Confidence

High on the source-level call graph and the captured-seam enumeration; medium on F2 reachability (depends on the 5 000-entry cap being crossed inside a batch), low-risk on the diagnostics findings. A first pass wrongly concluded the grid raster was unobservable; `get_grid_status` was found on a second sweep and the finding was corrected to the world-scoping leak.
