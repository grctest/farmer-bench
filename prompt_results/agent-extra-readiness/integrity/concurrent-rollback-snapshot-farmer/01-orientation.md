# Stage 1 — Orientation

Do the status tools disclose session limits, failing-batch risk and the snapshot seams before
the agent issues calls?

## Contract

`lat.md/runner-internals.md#Session snapshots and perturbation` says transactional batches
snapshot every mutable seam, and `lat.md/runner-internals.md#Guards, limits, and validation`
says `sessionOperatorTelemetry` exposes active and impending `phaseLocks` on observations.
Nothing in `lat.md/` promises the observation discloses batch-rollback policy or snapshot seams.

## What the live observation exposes

`get_observation` is decorated by
`src/farmbench/runner/dispatcher.ts#invokeToolInternal` → `withObservationRounds`
(`src/farmbench/tools/tool-codes.ts:113`), which adds a `rounds` object
(`{used,left,max,phase}`) and the `phaseLocks` array from
`src/farmbench/runner/dispatcher.ts#sessionOperatorTelemetry`.

Fixed-seed probe result (`probes/probe-rollback.seed1.out` → `orientation`,
`runtime-probed`):

| Disclosure | Observed |
|---|---|
| Round budget | yes — `rounds: {used:0,left:10,max:10,phase:"morning"}` |
| Active/impending 3-strike locks | yes — `phaseLocks` key present (empty before failures) |
| Batch/rollback policy | **no** — no observation key matches `snapshot|rollback|batch` |
| Snapshot seam list | **no** |
| Public tool to snapshot/restore a batch | **no** — the only matching tool name is `process_value_added_batch` (unrelated domain name) |

## What works

- Limits are disclosed: the round budget and 3-strike `phaseLocks` (with clearing phase/tick
  recovery) are in every observation through `sessionOperatorTelemetry`.
- Tool availability and per-call result metadata (`roundsUsed`, `roundsLeft`, `phaseClosing`)
  are on every envelope through `src/farmbench/runner/dispatcher.ts#envelope`.

## What is missing or broken

- No disclosure that a batch is *not* transactional. An agent that sends two calls in one batch
  gets independent settlement (see [05-evidence.md](05-evidence.md)); nothing in the observation
  warns that a sibling failure will not undo a successful call.
- No disclosure of the snapshot seams (`run`, transcript length, idempotency, failure counts,
  locked calls, grid store, checkpoint), so an agent cannot tell which seams a rollback would
  touch — or whether rollback exists at all.
- There is no agent-facing snapshot/restore tool (nor should there be); this is consistent with
  `lat.md/runner-internals.md#Guards, limits, and validation` which treats snapshots as runner
  internals.

## Fix

If batches are meant to stay independent, remove the "transactional batch" claim or state the
independent-batch policy in `sessionOperatorTelemetry` (e.g. `batchPolicy: 'independent'`).
If transactional batches are intended, add a `batchPolicy` / `rollbackAvailable` field to
`SessionOperatorTelemetry` so an agent can predict what happens when one call in a batch fails.

