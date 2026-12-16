# Stage 5 - Mitigation

## What works (source-verified)

- `manage_dairy action=cool` and the plumbing/cooler service path (`serviceCooler`, priced capacity sized to ambient heat, bounded by the published ceiling) mutate the persisted cooler seam and therefore the tank's recovery rate.
- The bound milking parlor and tank machine condition feed the dairy path; a robotic milker can satisfy the parlor gate.
- Night emergency coverage: rostering a hand on call plus a labour reserve bond funds overtime instead of losing product (`resolveNightEmergency`).

## Gaps for an agent

- **No action ends an active cooler-failure event.** `coolerFailure` is `isEventActive(state.events, 'cooler_failure', ticks)` in `livestock.ts`; the event expires on its own duration. Servicing the cooler does not clear it, and no tool cancels the event, so paying for mitigation cannot stop the failure (Medium - the prompt's caveat).
- The cooler service readout does not state the tank margin (capacity minus ambient gain) so the agent cannot tell whether service is sufficient (Low).

## Fix

Let a completed cooler service (or a replacement machine) clear the `cooler_failure` event (or reduce its severity), and publish the capacity-versus-ambient margin.
