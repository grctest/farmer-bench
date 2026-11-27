# 09 — Evidence and settlement

## Question
Does a fixed `--seed 1` season produce observable evidence that this slice holds, or is it cosmetic?

## Persona framing
AI agent driving an intra-batch probe from one `--seed 1` session: capture mutable state, submit an `invokeBatch` whose early steps mutate grid/work-order state and whose later step fails, then compare the same session immediately before and after the failed batch.

## Probes actually executed
- Executed with `/workspace/.bun/bin/bun` from `/tmp/opencode/probe19.ts`: `createRun({seed:'1'})` → `createSession` → `invokeBatch([borrow_operating_line(5000), audit_missing_second_call({})])`.
- Observed: codes `OK,UNKNOWN_TOOL`; canonical state hash before == after (`true`); `finance.debtCents` 0 before batch, 5000 inside the batch, 0 after restore.
- A separate dry-run probe on the same seed confirmed `invokeDryRun` leaves state unchanged; see prompt 10.

## Settlement summary
The snapshot's captured seams (state via run identity swap, grid via deep clone, idempotency/transcript via truncation) are restored in the exercised intra-batch case. Not proven for every handler or for in-place nested mutations.

## What remains unverified
No live model provider was invoked (no operator authorization). No full 365-day `--driver scripted_farm_year` replay was treated as evidence for this narrow lens; stage conclusions rest on the cited live-caller chains and the probes listed above. Where no probe is listed for a stage, that stage is source-verified only.
