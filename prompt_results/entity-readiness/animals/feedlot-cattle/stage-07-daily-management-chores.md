# Stage 7 — Daily chores

Verdict: partial. Evidence: source-verified.

`CARE_TASK_SPECS:54-135` includes feed, water, `clean`, inspect, vet, dispose; `ROUTINE_PROCEDURES:35-89` includes dehorn/castrate/tag/hoof/dental for feedlot. `species-husbandry.ts` publishes due-work alerts and Night decay; the scheduler binds worker/contractor capacity through the standard work-order path.

Gap (FF-F4): no dedicated `pen_cleaning` id — only the generic `clean` task. A skipped or blocked chore leaves an observable due state rather than silently applying gain, and duplicate claims in a tick are rejected.
