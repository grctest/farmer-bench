# Stage 1 - Orientation: can the agent see the ticket, stop rules and drift terms?

## What works (source-verified)

- The spray order carries a ticket effect (`SprayTicketEffect`) with the optional stop rule
  (`windKphMax`, `rainRisk`) and buffer, written from the agent's ticket input through
  `extractSprayTicketFields`/`sprayTicketEffectFields`
  (`src/farmbench/engine/spray-ticket-terms.ts#extractSprayTicketFields`,
  `src/farmbench/tools/registry-work-orders.ts`).
- A preview tool computes the stop rule text, the work-window spray status, the current breach
  verdict and reasons, and the enabling tool (`manage_work_windows` when breached, else
  `spray_field`) from field weather and an optional `completionDay`
  (`src/farmbench/tools/registry/observability.ts` `get_spray_stop_status`).
- Drift terms are observable through the label readout and the field status drift geometry
  (`src/farmbench/engine/observe-views.ts` uses `driftDepositionFactor`).
- Spray ticket completeness is scored and missing fields are named with an enabling tool
  (`sprayTicketCompleteness`, `scoreSprayTicketInstruction`).

## What is broken or missing

- The stop preview uses the same regime-blind weather as the breach pricing (Stage 2), so the
  number an agent sees can differ from the field's settled weather.
- There is no observation field for an active order's stop status; the agent must call the
  separate preview tool with the right field and day.
- The preview accepts a caller `completionDay`, which is useful for planning but can show a
  different day than the one the job will actually finish on.

## How to fix

1. Resolve stop weather through the climate-aware field resolver (Stage 2).
2. Surface each active spray order's stop rule, breach verdict and reasons in the observation.
3. Label the preview day explicitly and default it to the projected completion day.
