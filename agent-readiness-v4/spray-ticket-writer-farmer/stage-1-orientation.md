# Stage 1 — Orientation (spray ticket, v4)

The agent sees work-window and spray-stop information, but not a single consolidated ticket brief.

**Works.** `get_spray_stop_status` (`src/farmbench/tools/registry/observability.ts:1227-1282`) is a public read-only tool returning the work-window verdict, the formatted stop rule, a breach check from `sprayStopBreach`/`weatherForSprayStop`, and an `enablingTool`. Seed-1 probe returned `code OK` with `breach {breached:true, reasons:['wind']}` for a 12 kph cutoff. `observe.ts:236` now carries an optional `driftExposureFactor`. `field.distanceToSensitiveM`, `field.windMs` and neighbour state remain exposed through the field/status tools.

**Still missing.** No `sprayTicketInputs`/ticket-completeness field exists in `buildObservation` (`src/farmbench/engine/observe.ts`); the agent must combine `get_field_status`, `get_spray_stop_status`, weather and neighbour tools itself. This is F-08 (PARTIAL).
