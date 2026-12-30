# The smoke-lightning-work-window farmer

Audit report for `prompts/environmental-prompts/18-smoke-lightning-work-window-farmer.md`.
Re-derived from current source and fixed-seed dispatcher probes on 2026-12-28.

## Verdict

**Ready — the consolidated smoke/lightning work window is seeded, exposed, and
enforced end-to-end across new bookings, in-flight and queued orders, and
paused-order resume, with every read path agreeing with the write gate.**

- The seeded smoke/lightning seam is real and deterministic (`weather.ops`
  stream), seeded at run creation so day-1 reads are truthful, cached
  night-by-night at day+1, and surfaced through `get_observation`,
  `manage_work_windows`, `get_spray_stop_status`, `get_field_microclimate`,
  `get_field_status` and a three-day `workWindowForecast`.
- `spray_field`, `harvest_field`, `plant_field`, `fertilise_field`,
  `start_work_order` (outdoor) and paused-order resume all refuse a closed
  window with `WORK_WINDOW_CLOSED` and an actionable `enablingTool`.
- In-flight and queued work orders are paused/held when the window closes; a
  live `wildfire_smoke` event folds into every read path and cached seam; a
  positional non-trafficable field closes the spray verdict consistently across
  reads and writes; `workWindowAlerts` emits a marginal advisory; and
  `manage_work_windows` read publishes thresholds, lightning probability and
  restart delay.
- The closed window is consequential (harvest delay accrues shatter loss and
  spray windows are lost), not cosmetic. The full scripted 365-day NAV run was
  not completed inside the probe budget, so the economic claim is
  mechanism-verified rather than a finished NAV comparison.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Source symbol anchors | 10/10 resolve beyond declaration | `source-verified` |
| Cited source files | 6/6 present | `source-verified` |
| `lat.md` references | 4/4 resolve | `source-verified` |
| Seeded draw determinism | identical on repeat, varies by year index | `runtime-probed` |
| Smoke gating (spray/harvest/outdoor) | blocked with `WORK_WINDOW_CLOSED` | `runtime-probed` |
| Lightning gating (spray/harvest/outdoor) | blocked, `restartDelayHours: 2` | `runtime-probed` |
| Night advance & rollover | day+1 and year+1 day 1 cached correctly | `runtime-probed` |
| Scheduling response | paused order holds/resumes; active pauses and queued holds on closure | `runtime-probed` (unit tests) |
| Read vs write parity | spray trafficability and wildfire-smoke reads agree with the gates | `runtime-probed` (probe + unit tests) |
| Profit | harvest-delay shatter + lost spray days (mechanism-verified) | `source-verified` + probe stats |

## Report contents

- [01-orientation.md](01-orientation.md) — what the agent can see on arrival
- [02-window-computation.md](02-window-computation.md) — seeded day flags and verdicts
- [03-smoke-gating.md](03-smoke-gating.md) — smoke restricts spray and outdoor work
- [04-lightning-gating.md](04-lightning-gating.md) — lightning closes the window
- [05-night-advance.md](05-night-advance.md) — nightly cache and alerts track the season
- [06-scheduling-response.md](06-scheduling-response.md) — rescheduling blocked work
- [07-profit.md](07-profit.md) — does the window cost yield or safety?
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with fixes
- [verification.md](verification.md) — probe commands and observed outputs

## Method

- Seed fixed to `1` and `2`; in-memory `createRun`/`createSession` sessions driven
  through the public dispatcher (`invokeTool`), no live model provider.
- Every claim is tagged `source-verified` (code/doc read) or `runtime-probed`
  (executed fixed-seed probe; commands in [verification.md](verification.md)).
- Probes were run from `/tmp` so no `probes/` tree in this folder was touched.
