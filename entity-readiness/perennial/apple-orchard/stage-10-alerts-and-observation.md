# Stage 10 — Alerts and observation (`apple`)

**Stage verdict: Partially functional.** Care alerts are actionable and wired; block age and load are absent from the compact observation.

## Evidence matrix

| Claim | Class | Source symbol / location | Result |
|---|---|---|---|
| `perennialBlockAlerts` emits `perennial:prune:<field>` and `perennial:thin:<field>` | S | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts:711–740` | pass |
| Severity `late > 30 days` | S | prune `high` at `:719`; thin `medium` at `:734` | pass |
| Enabling tools `prune_perennial_block` / `thin_perennial_fruit` exist | S | `registry/perennial-blocks.ts:102`, `:131`; alert payload `:723`, `:738` | pass |
| Alerts reach `buildObservation` | S | `src/farmbench/engine/observe-views.ts:2794` (`allAlerts`); `src/farmbench/engine/observe.ts#buildObservation:2170`, `#buildObservationTail` import `:2148` | pass |
| `expectedWindow` and `nextOpenDay` disclosed on tool results | S | `src/farmbench/tools/registry/perennial-blocks.ts#careWindowData:29–53` | pass |
| Payback warning for a four-year block | S | `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts:824–851`; `observe-views.ts:2795` | pass |
| `buildObservation` surfaces block age and load with next tool | S | `src/farmbench/engine/observe.ts#FieldObservation:674–740` has no perennial field; age/load only in `get_perennial_status` (`registry/perennial-blocks.ts:349–363`) | **fail P-08** |
| `perennialPaybackAlerts` carries an enabling tool | S | `observe-alerts.ts:844–849` has no `enablingTool` | minor gap |

## Full trace

- **Tool/action** — read-only `get_perennial_status`, `get_perennial_profiles`, and the care/status mutation results.
- **Registration/availability** — all `phase '*'` reads reachable on day 1; care alerts surface in every interactive phase.
- **Handler** — status handler maps persisted block fields into `yearsToBearing`, `salvageValueCents`, `costVsRealizableValue`, `paybackBeyondHorizon` (`:311–377`).
- **Engine mutation** — none; `perennialBlockAlerts` is pure over state.
- **Scheduler/Night** — no Night caller; alerts are recomputed per observation, so they reflect current day.
- **Observation** — `buildObservation` includes `allAlerts`, so prune/thin windows and lateness are visible; `perennialPayback` is a separate slice. Neither slice includes age or `cropLoadPct` on the per-field observation.
- **Ledger/NAV** — no posting; status reports the profile-based salvage (see P-04).
- **Invariants** — alert ids include field id and are stable; no duplicate-id guard, but `perennialBlockAlerts` emits at most one prune and one thin alert per field per day.

Recovery path from an alert is explicit: call the named enabling tool in the next open window; a late prune now points to `nextOpenYearIndex = yearIndex + 1`.
