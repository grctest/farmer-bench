# Audit: The smoke–lightning work-window farmer

## Verdict

**Partially ready.** The consolidated work window is a real seeded, per-day verdict, is default-enabled, is observable, and is enforced at work-order creation and resume. The remaining gaps are field-resolution and seed-plumbing: the top-level observation applies one global trafficability boolean via `some()`, the `manage_work_windows` read returns alert ids only, and the published profit lens is a declarative yield proxy rather than a season played through the gate.

- **Lens:** seeded smoke and lightning flags gating spray, harvest and outdoor work through one consolidated work window.
- **Method:** source-first. Read root `README.md`, the non-test `lat.md/` docs (not `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`), then traced every cited symbol in `src/`. **Runtime-probed: none** — `bun` is not installed in this shell, so no fixed-seed CLI run or dispatcher call was executed. Every claim below is **source-verified** unless explicitly labelled otherwise.
- **Scope:** system functionality and agentic operations only. Smoke generation sources, pesticide choice, marketing, home life and succession are out of scope.

## Stage documents

| Stage | Doc | Verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Works (with gaps) |
| 2. Window computation | [stage-2-window-computation.md](stage-2-window-computation.md) | Works |
| 3. Smoke gating | [stage-3-smoke-gating.md](stage-3-smoke-gating.md) | Works |
| 4. Lightning gating | [stage-4-lightning-gating.md](stage-4-lightning-gating.md) | Works (with gaps) |
| 5. Night advance | [stage-5-night-advance.md](stage-5-night-advance.md) | Works |
| 6. Scheduling response | [stage-6-scheduling-response.md](stage-6-scheduling-response.md) | Works (with gaps) |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Unproven |

## Primary evidence

- Design: `lat.md/weather#Work windows`, `lat.md/cli-and-operations`, `lat.md/tool-catalog`, `lat.md/tool-domains#Work-order tools` and `#Schema fallbacks`, `lat.md/environmental-systems#Environmental readiness integration`.
- Engine: `src/farmbench/engine/work-windows.ts` (all cited symbols present), `src/farmbench/engine/weather.ts#createClimateSystem`, `src/farmbench/engine/observe-views.ts#projectWeatherView`, `src/farmbench/engine/scheduler/carry-over.ts`.
- Tools: `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries` (registered in `src/farmbench/tools/registry.ts:100,128`), `src/farmbench/tools/registry-work-orders.ts:416-436`, `src/farmbench/tools/registry/scheduler.ts:1345-1420`.

Full ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
