# Stage 5 — Job wiring

Question: are stops enforced inside the actual spray loop?

## Design intent

`lat.md/crop-operations.md` and `lat.md/tool-catalog.md` define the spray work order and its application loop.

## What works (source-verified)

- `crop-operations.ts#completeSprayWorkOrder` calls `weatherForSprayStop` (~`:863`) and `sprayStopBreach`, routes a breach through `priceSprayStopBreach`, and applies drift deposition (~`:685-703`); `crop-interventions.ts:294` wires the intervention path. The stop result is a real settlement, not a notice.

## What is broken / missing for an AI agent

- **Medium finding:** enforcement happens only at completion (`:863-872`), after the job has been worked. The agent has no in-loop pause/resume action, so it cannot obey a stop *mid-job* — the precise edge this lens audits.

## How to fix

Add a weather-pause to `engine/scheduler/work-orders.ts` and a `pause_spray`/`resume_spray` tool in `tools/registry/field-work.ts`, reusing the auto-resume rule used by other weather pauses.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Stop/price wiring present in crop-operations.ts:865-870; no change this pass.
