# Stage 2 — Stop rules

Question: does rain or wind genuinely trigger a mid-job stop?

## Design intent

`lat.md/compliance-trade.md` and `lat.md/weather.md` define the rain/wind stop thresholds.

## What works (source-verified)

- `weatherForSprayStop` (`spray-ticket-terms.ts:226`) derives weather from seeded field conditions; `sprayStopBreach` (`:241-258`) compares it against the ticket's wind/rain cutoffs and is live (earlier runtime probe confirmed a real cutoff comparison). `get_spray_stop_status` surfaces the breach preview (`:2575`).

## What is broken / missing for an AI agent

- The breach is evaluated at *completion*, not mid-job (finding 1). There is no `pause_spray`/`resume_spray` tool, so "stopping" means declining to finish the work order, which the agent must infer rather than execute.

## How to fix

Add a scheduler weather-pause action plus a field-work tool so the agent can halt an in-flight spray job and auto-resume when conditions clear.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Cutoff comparison is real (:226/:241); no mid-job pause action remains open (Medium).
