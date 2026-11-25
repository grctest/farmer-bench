# Findings and fixes — smoke–lightning work-window farmer (v2)

Original re-derivation from current `src/**`; no old findings copied. Seed-1 pure-function probe found 182 smoke-restricted days and 24 lightning days. Full dispatcher probes were blocked by injected `EIO` on `bun` reads of `src/**`; no live model provider was used. Profit rests on `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| W-01 | **High** | Resume conditions cannot express smoke/lightning, `windowOpen` is only the due date, and no nightly auto-resume exists — blocked work cannot settle on reopen. | 6 |
| W-02 | Medium-High | `outdoor` verdict is computed but never gates crew/outdoor work; only spray/harvest are gated. | 3,4 |
| W-03 | Medium | `restartDelayHours` is set/returned but never applied as a real delay. | 2,4,6 |
| W-04 | Medium | No work-window scenario/counterfactual or priced consequence; seed 1 remains unprofitable. | 7 |
| W-05 | Low | `manage_work_windows action=enable` uses literal seed `'farmbench'` while the climate tick uses the run seed. | 1,5 |
| W-06 | Low | Resume `observedFromArgs` takes weather numbers from callers instead of state. | 6 |

**Counts:** Critical 0 · High 1 · Medium-High 1 · Medium 2 · Low 2.

---

## W-01 — High — rescheduling is blind to the window

- **Evidence:** `src/farmbench/engine/scheduler/carry-over.ts:65-85` closes `ResumeConditions` to `min_soil_temp/max_soil_moisture/wind_below/no_rain_next_ticks` and rejects other keys (`:88-97`); `ObservedConditions` (`:72-78`) has no smoke/lightning. Both resume tools in `src/farmbench/tools/registry/scheduler.ts` compute `windowOpen` solely from `order.dueDay` and hard-code `operatorAvailable:true`; there is no `workWindowGate`/`assessWorkWindow` call in `engine/scheduler/**` and no Night caller of `autoResumePlan`. [[lat.md/scheduler#Carry-over and resume]]
- **Why it blocks:** the persona cannot hold a spray/harvest order until smoke clears or lightning passes, and reopening windows do not restart work — the loop dead-ends at "rejected".
- **Fix:** extend the condition/observed types with smoke/lightning fields derived from the cached seam, conjoin `workWindowGate` into `windowOpen`, call `autoResumePlan` from the Night scheduler with an `enablingTool:'resume_work_order'` alert, and add a reject → hold → reopen → settle test.

## W-02 — Medium-High — outdoor/crew verdict ungated

- **Evidence:** `work-windows.ts:157-175` computes the `outdoor` verdict (smoke/lightning/trafficability), but the only `workWindowGate` call is `registry-work-orders.ts:218` with `operation = 'spray' | 'harvest'` (`:213-214`). No crew/labour dispatch path consumes the `outdoor` code.
- **Why it blocks:** "one shared gate across all outdoor work" is only two-thirds implemented; crew safety on a lightning day is unmanaged.
- **Fix:** gate crew/outdoor work creation/activation via `workWindowGate(state, 'outdoor', trafficable)` with `LIGHTNING_WINDOW`/`SMOKE_RESTRICTED` codes.

## W-03 — Medium — restart delay never applied

- **Evidence:** `work-windows.ts:75` sets `restartDelayHours = lightning ? 2 : 0`; `:191-201` returns it; `registry-work-orders.ts:230` surfaces it in rejection data. A `src/`-wide trace finds no other reader.
- **Why it blocks:** the lightning safety pause has no duration effect, so the agent sees a number it cannot use.
- **Fix:** implement the delay in the scheduler's resume eligibility (or delete the field and document instantaneous reopening).

## W-04 — Medium — no scenario/counterfactual and no priced consequence

- **Evidence:** no work-window id in `src/farmbench/runner/lifecycle-drivers.ts` or `scenario-library.ts`; `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no window arm; no smoke/lightning term in `engine/yield.ts`, `engine/safety.ts`, ledger or `scoring.ts#scoreFarmRun`; reference seed-1 profit −470,673 cents.
- **Why it blocks:** no evidence window-aware play beats naive play, and ignoring the window is free apart from a refused action.
- **Fix:** add a priced unsafe-work/smoke-quality channel and a `work_window_response` driver with `NAV(aware) > NAV(naive)`; keep flags bidirectionally verified.

## W-05 — Low — enable tool uses a different seed

- **Evidence:** `src/farmbench/tools/registry/work-windows.ts:34` calls `enableWorkWindows(state)` with default `'farmbench'` (`work-windows.ts:83-86`), while `createClimateSystem` enables with the run seed (`weather.ts:956-961`) and `advanceWorkWindowNight` uses the run seed (`weather.ts`/`labor-system.ts`).
- **Why it blocks:** an agent that calls `enable` first sees one day of flags from the wrong seed.
- **Fix:** pass `context.seed` into the tool handler or make `enable` a no-op when a seam already exists.

## W-06 — Low — caller-supplied resume observations

- **Evidence:** `registry/scheduler.ts#observedFromArgs` takes four weather numbers from tool input rather than deriving them from `dailyWeather` + cached seam (prior audit noted the same shape; current source still has no state-derived feed).
- **Why it blocks:** a resume can be justified by conditions that do not match the run.
- **Fix:** derive observed soil moisture/temp/wind/rain and window flags from state, using caller values only as optional overrides with an audit note.

---

## Resolved since the prior audit (verified in current source)

- Seam is default-enabled with the run seed at `weather.ts#createClimateSystem:956-961` (prior: never enabled).
- Night cache writes the **upcoming** day (`work-windows.ts:104-119`), fixing the off-by-one.
- `workWindowForDay` uses `rngPhaseCoordinate(yearIndex, ...)` (`:55-60`), fixing the ignored year index and mixed-seed flags.
- `assessWorkWindow` + `workWindowGate` genuinely block spray/harvest with canonical `SMOKE_RESTRICTED`/`LIGHTNING_WINDOW` codes carrying `enablingTool` (`registry-work-orders.ts:213-234`; `tool-codes.ts:274,338,552,555`).
- Observation exposes smoke/lightning/work-window verdicts (`observe.ts:904-931`, `observe-views.ts:1027-1044`), alerts carry enabling tools (`work-windows.ts:203-239`), and alert-named tools are promoted into the prompt slice (`prompt.ts:282-293`).
- `manage_work_windows` is registered and `get_spray_stop_status`/`get_field_microclimate` expose the verdict; `input-schema-fallbacks` expose `action/fieldId/smokeIndex`.
- Reference seeds 2–3 are profitable (prior audit had all seeds ~−$50k).

## Recommended fix order

1. **W-01** — make resume window-aware with nightly auto-resume; otherwise the loop has no completion path.
2. **W-02** — gate crew/outdoor work with the `outdoor` verdict.
3. **W-03** — apply `restartDelayHours` or remove it.
4. **W-04** — add a priced consequence and the `work_window_response` counterfactual.
5. **W-05, W-06** — unify the enable seed and derive resume observations from state; re-probe with a seed-1 dispatcher run when `EIO` clears.
