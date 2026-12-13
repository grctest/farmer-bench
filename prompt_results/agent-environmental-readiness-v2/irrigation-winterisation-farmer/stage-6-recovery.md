# Stage 6 - Recovery: does the system work again after repair?

## What works (source-verified)

- A live burst physically blocks irrigation: `pipeBurstIrrigationGate` /
  `applyBurstFromField` return `PIPE_BURST_ACTIVE` with `burstUntilDay` and
  `enablingTool: repair_burst_pipe`, and the same gate is read at order time and at settlement
  (`src/farmbench/engine/water-rights.ts#applyBurstFromField`,
  `src/farmbench/engine/water-rights.ts` feasibility call sites, `src/farmbench/engine/agronomy.ts`).
- `repair_burst_pipe` clears `burstUntilDay` and `burstCostPosted`, so irrigation feasibility returns
  immediately after the paid repair instead of waiting out the 21-day window.
- If the agent does not repair, the stamp expires after `BURST_REPAIR_WINDOW_DAYS` (21) through
  `burstActive`, so the system does recover eventually.

## What is broken or missing

- Recovery does not require winterisation: after repair the field is back in service and, because
  of the once-per-year burst cap (Stage 4), cannot burst again that year - so the agent can skip
  winterisation after a single paid repair.
- The 21-day window is an absolute-day stamp; there is no observation of days remaining beyond
  `burstUntilDay`.
- Nothing distinguishes a repaired system from a never-burst system in the status read (other
  than the absent stamp).

## How to fix

1. Re-arm the burst hazard after repair while the field is unwinterised (Stage 4 fix).
2. Publish `burstDaysRemaining` in the status readout.
3. Record the repair in `lastTileInspection`-style history so the agent can see it happened.
