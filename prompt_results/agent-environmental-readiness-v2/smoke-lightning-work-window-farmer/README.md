# Audit: The smoke–lightning work-window farmer (v2, original re-analysis)

## Verdict

**Partially ready.** Core gap: smoke/lightning now genuinely gate spray and harvest work orders, but the `outdoor/crew` verdict is never enforced and resume conditions cannot express smoke/lightning (no nightly auto-resume), so a blocked order cannot be held and settled when the window reopens.

- **Lens:** seeded smoke and lightning flags gating spray, harvest and outdoor work through a consolidated work window.
- **Method:** read the prompt + root `README.md` + all non-test `lat.md/*.md` docs, then re-derived findings from current `src/**`. Seed-1 pure-function probe: **182** days with smokeIndex ≥ 55 and **24** lightning days. Full dispatcher probes blocked by injected `EIO` on `bun` reads of `src/**`; no live model provider used.
- **Scope:** one shared work-window gate across outdoor work; no smoke generation, pesticide choice, or marketing; home life and succession out of scope.

## Stage documents

| Stage | Doc | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Works |
| 2. Window computation | [stage-2-window-computation.md](stage-2-window-computation.md) | Works |
| 3. Smoke gating | [stage-3-smoke-gating.md](stage-3-smoke-gating.md) | Works |
| 4. Lightning gating | [stage-4-lightning-gating.md](stage-4-lightning-gating.md) | Partial |
| 5. Night advance | [stage-5-night-advance.md](stage-5-night-advance.md) | Works |
| 6. Scheduling response | [stage-6-scheduling-response.md](stage-6-scheduling-response.md) | **Broken** |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Partial |

## Key docs and symbols

- `lat.md/weather#Work windows`, `lat.md/cli-and-operations`, `lat.md/tool-catalog#Info, compliance, and systems`, `lat.md/tool-domains#Work-order tools`, `lat.md/simulation#Tick ordering`.
- `src/farmbench/engine/work-windows.ts#workWindowForDay` (:50-77), `#assessWorkWindow` (:122-176), `#workWindowGate` (:183-201), `#advanceWorkWindowNight` (:104-119), `#workWindowAlerts` (:203-239); constants at :14-16.
- `src/farmbench/engine/weather.ts#createClimateSystem` (:944-961) — default-enables the seam with the run seed.
- `src/farmbench/tools/registry-work-orders.ts:213-234` — hard spray/harvest gate. `src/farmbench/tools/tool-codes.ts:338,552` — canonical codes.
- `src/farmbench/engine/scheduler/carry-over.ts#ResumeConditions` (:65-85); `src/farmbench/tools/registry/observability.ts#get_spray_stop_status` (:1327).

## What works

The seam is default-enabled with the run seed, flags are consolidated per day from the seeded `weather.ops` stream (yearIndex now in the RNG coordinate), Night caches the upcoming day, spray/harvest work orders are blocked with canonical codes and enabling tools, alerts and raw verdicts are observable, and alert-named enabling tools are promoted into the prompt.

## What is broken

The `outdoor` verdict is computed but never gates crew/outdoor work; resume conditions are closed to wind/soil/rain only (no smoke/lightning), `windowOpen` is just the due date, there is no nightly auto-resume, and `restartDelayHours` is returned but never applied. No work-window scenario/counterfactual exists and seed 1 still loses money.

Full ranked evidence and fixes: [findings-and-fixes.md](findings-and-fixes.md).
