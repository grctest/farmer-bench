# Stage 4 — Lightning gating

The second hard test is whether lightning probability closes harvest and protects outdoor crews. As with smoke, the read verdict and alert are real, but there is no execution path from the flag to a harvest refusal, a crew pause or a safety consequence. The only lightning-specific extra state, `restartDelayHours`, is dead code.

## What works

- `LIGHTNING_BASE_PROBABILITY = 0.06` is a real seeded constant (`src/farmbench/engine/work-windows.ts:15`) drawn with `bernoulli` on `weather.ops` and scaled ×2 for days 120–260 and ×0.4 otherwise (`:51-58`). It is genuinely season-shaped rather than a static label.
- A lightning day forces `status:'closed'` for both spray and harvest and closes `outdoor` (together with trafficability) in `assessWorkWindow` (`engine/work-windows.ts:116-136`), with reason `'lightning'` prepended.
- `workWindowAlerts` emits `workwindow:lightning` with message `Lightning window: outdoor crews must pause`, severity `high` (`:163-170`), and the alert is merged into `buildObservation` (`engine/observe.ts:961`). [[lat.md/weather#Work windows]]

## What is broken or missing for an AI agent

- **No harvest or crew gate consumes the flag.** The only production caller of `assessWorkWindow` is the read tool (`tools/registry/work-windows.ts:44`). `createHarvestWorkOrder` blocks on maturity and `field.trafficable` and otherwise only *warns* on forecast frost with an override (`tools/registry-work-order-harvest.ts:60-80,210-230`); it never asks about lightning. Scheduler and crew paths use capacity, qualification and due dates (`engine/scheduler/index.ts`, `engine/scheduler/carry-over.ts:330-375`). Lightning therefore cannot stop a combine or a hired hand.
- **The worker-safety system is unrelated.** `evaluateWorkSafety` gates on sprayer certification, required certificates and label/regulatory flags (`src/farmbench/engine/safety.ts:65+`); the Night hazard passes in `engine/safety-system.ts` handle heat and ergonomics. Neither imports `work-windows.ts` nor reads the lightning flag. [[lat.md/environmental-systems#Worker safety]]
- **`restartDelayHours` is dead.** It is defined on `WorkWindowDay` and set to `2` on lightning days (`engine/work-windows.ts:23,64`) but is never read anywhere in `src/` or `tests/`, never returned by the `read` tool (`tools/registry/work-windows.ts:44-54`), and never applied to a work order or crew schedule.
- **The probability is invisible.** The agent sees only a closed status and the reason `'lightning'`; the numeric probability (the 0.06 base and seasonal scaling) is never surfaced, and the `read` result contains no `lightningWindow` field or probability estimate.
- **Default runs have no lightning at all.** As in stages 2–3, the seam is off unless the agent explicitly calls `manage_work_windows action=enable`, and no scenario or driver does so.

## How to fix

- Wire `assessWorkWindow` into `createHarvestWorkOrder` and the crew/field-work activation path; reject with a new canonical `LIGHTNING_WINDOW` code when `windows.harvest.status === 'closed'` or `windows.outdoor.status === 'closed'`, with an explicit override only if the product decision allows storm work.
- Feed the lightning flag into `evaluateWorkSafety` (`src/farmbench/engine/safety.ts:65`) as an observed condition, so `regulatoryBlock`/safety reasons reflect crew exposure rather than certification alone.
- Either consume `restartDelayHours` as a real delay on resume/activation (e.g. store it on the paused work order and require two hours before `resume_work_order` succeeds) or delete it from `WorkWindowDay` so there is one honest source of lightning consequence.
- Surface the derived probability and the boolean in `FieldObservation`/`Observation` and in the `read` tool data, and add a seeded test that a lightning day refuses a harvest order and pauses a crew order.

## Evidence

Source-verified: `engine/work-windows.ts:15,23,51-64,116-136,163-170`; `engine/observe.ts:961`; `tools/registry/work-windows.ts:44-54`; `tools/registry-work-order-harvest.ts:60-80,210-230`; `engine/safety.ts:65+`; `engine/safety-system.ts`; `engine/scheduler/carry-over.ts:330-375`; `tests/unit/engine/work-windows.test.ts:30-76`. Runtime safety/work-order probe unavailable (environment EIO), see folder README.
