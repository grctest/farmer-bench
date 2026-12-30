# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree.
Evidence classes: `source-verified` (static) and `runtime-probed` (fixed-seed
dispatcher probes, seed `1` / `2`, in-memory `createRun` + `createSession` +
`invokeTool`, no live model provider).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/work-windows.ts#workWindowForDay` | yes | yes | yes | 5 |
| `src/farmbench/engine/work-windows.ts#advanceWorkWindowNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/work-windows.ts#assessWorkWindow` | yes | yes | yes | 15 |
| `src/farmbench/engine/work-windows.ts#workWindowAlerts` | yes | yes | yes | 5 |
| `src/farmbench/engine/work-windows.ts#SMOKE_RESTRICT_INDEX` | yes | yes | yes | 5 |
| `src/farmbench/engine/work-windows.ts#LIGHTNING_BASE_PROBABILITY` | yes | yes | yes | 2 |
| `src/farmbench/tools/registry/work-windows.ts#workWindowToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` | yes | yes | yes | 8 |
| `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder` | yes | yes | yes | 2 |

## Source files cited

- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/scheduler/carry-over.ts` — present
- `src/farmbench/engine/work-windows.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry/work-windows.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/weather.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/weather.md` | yes |
| `lat.md/cli-and-operations.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |

## Runtime probes

All probes were run from the repository root with `bun /tmp/<probe>.ts`, so the
report folder's `probes/` (if any) was not modified.

### 1. Seeded draw distribution — `probe-window-days.ts`

```
year=0 open=114 marginal=69 closed=182 lightning=24 closedPct=49.9 longestClosed=5
year=1 open=114 marginal=65 closed=186 lightning=24 closedPct=51.0 longestClosed=9
SMOKE_RESTRICT_INDEX 55 LIGHTNING_BASE_PROBABILITY 0.06
```

Season slices (`probe-window-season.ts`):

```
spring/planting days 90-140: open=13 marginal=13 closed=25 lightning=1 longestClosedRun=4
spray season days 120-230: open=30 marginal=24 closed=57 lightning=16 longestClosedRun=5
harvest days 230-320: open=29 marginal=15 closed=47 lightning=5 longestClosedRun=5
standing shatter pct at 1,2,3,5 days: [0.4, 0.8, 1.2, 2]
```

### 2. Fresh-session orientation — `probe-orient.ts`

```
workWindow seam at start: null
manage_work_windows read day1: OK  windows all open
obs weather keys: ... workWindow, workWindowForecast (3 rows) ...
obs weather.smokeIndex: undefined  lightning: undefined
enable: OK {"enabled":true}
seam after enable: {"today":{"yearIndex":0,"day":1,"smokeIndex":42,...}}
read after enable: marginal / reasons ["smoke:42"]
```

### 3. Smoke and lightning gating across days — `probe-gating.ts`

```
== OPEN day 2 (smoke=1 lt=false) ==
spray_field: NOT_FOUND (proceeded past the window gate)
harvest_field: FROST_RISK (proceeded past the window gate)

== SMOKE day 3 (smoke=58 lt=false) ==
spray_field: PRECONDITION_FAILED {"code":"WORK_WINDOW_CLOSED","reason":"SMOKE_RESTRICTED","reasons":["smoke:58"],"enablingTool":"manage_work_windows"}
harvest_field: PRECONDITION_FAILED {"code":"WORK_WINDOW_CLOSED","reason":"SMOKE_RESTRICTED"}
obs alerts: ["workwindow:smoke"]

== LIGHTNING-only day 145 (smoke=17 lt=true) ==
spray_field / harvest_field: PRECONDITION_FAILED {"reason":"LIGHTNING_WINDOW","restartDelayHours":2}
obs alerts: ["workwindow:lightning"]

== SMOKE+LIGHTNING day 136 (smoke=69 lt=true) ==
code: LIGHTNING_WINDOW, reasons: ["lightning","smoke:69"]
```

### 4. Night advance and rollover — `probe-night.ts`

```
night from day2 -> {"yearIndex":0,"day":3,"smokeIndex":58,"lightningWindow":false}
expected day3   -> {"yearIndex":0,"day":3,"smokeIndex":58,"lightningWindow":false}
night from day365 -> {"yearIndex":1,"day":1,"smokeIndex":40,"lightningWindow":false}
expected year1 day1 -> {"yearIndex":1,"day":1,"smokeIndex":40}
```

### 5. Scheduling response — `probe-scheduling4.ts` / `probe-scheduling5.ts`

```
configure_machine: OK
activate day2: OK (status active)
tick on closed day3 (smoke 58):
  before: active 0% progress, 28.166 km remaining
  after : active 72.67% progress, 7.699 km remaining, pausedReason null
pause day2: OK (paused_operator)
resume on closed day3: SMOKE_RESTRICTED (action hold)
resume on open day5: OK (status active)
```

### 6. Trafficability read/write parity — `probe-traffic.ts`

```
field F-001 trafficable=false
manage_work_windows read (no fieldId): open / OK
manage_work_windows read (fieldId F-001): closed / TRAFFICABILITY / install_tile
get_spray_stop_status F-001: spray open / OK          <-- contradicts write gate
spray_field F-001: PRECONDITION_FAILED TRAFFICABILITY
harvest_field F-001: PRECONDITION_FAILED TRAFFICABILITY
```

### 7. Wildfire smoke event read/write parity — `probe-wildfire.ts`

```
seam: {smokeIndex:1, lightningWindow:false}
get_observation: weather.smokeIndex 1; workWindow all open
spray_field: PRECONDITION_FAILED WORK_WINDOW_CLOSED reason SMOKE_RESTRICTED reasons ["smoke:80"]
```

### 8. First-morning closed seed — `probe-seed2-day1.ts`

```
true day1 flags: {"yearIndex":0,"day":1,"smokeIndex":97,...}
seam at start: null
read day1 morning: open
obs smokeIndex: undefined
seam after first tick: {"smokeIndex":97,...}
read after first tick: closed / SMOKE_RESTRICTED
```

### 9. Planting bypass — `probe-plant-gate.ts` / `probe-plant-gate2.ts`

```
day 3 smoke 58
plant_field: FROST_RISK (never reached the window gate)
plant_field + frostOverride: proceeds to seed validation
start_work_order till/weed: SMOKE_RESTRICTED
```

### 10. Forecast parity — `probe-forecast.ts`

```
forecast dayOffset 1 day 3: SMOKE_RESTRICTED | truth smoke 58
forecast dayOffset 2 day 4: SMOKE_RESTRICTED | truth smoke 61
forecast dayOffset 3 day 5: OK | truth smoke 28
```

### 11. Full-year scripted run (not completed)

`runScriptedFarmYear('1')` was started and interrupted after more than 20
minutes without producing a result; the environment's full-year loop is too
slow for a live probe. No NAV figure is claimed from it.

## Summary

- Anchors checked: 10; missing: 0; zero-caller: 0; unexported: 0.
- lat.md references unresolved: 0.
- Runtime probes executed: 11; all outcomes recorded above.


---

## Implementation re-verification (2026-12-30)

Targeted commands run after the remediation, from the repository root:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/work-windows.test.ts` | 13 pass / 0 fail |
| `bun test tests/unit/engine/smoke-and-bees-environmental.test.ts tests/unit/engine/work-window-forecast.test.ts` | 13 pass / 0 fail |
| `bun test tests/unit/engine/w8-environmental-readiness.test.ts` | 17 pass / 0 fail |
| `bun test tests/unit/engine/scheduler-gate.test.ts -t "work window"` | new F2 active-order test passes; queued-hold test passes in full run |
| `bunx biome check` on touched files | 0 errors; pre-existing warnings only |

Runtime probe (fixed seed `1`, in-memory `createRun`/`createSession`, active
`wildfire_smoke` event with cached seam `smokeIndex: 1`):

```
get_observation:   smokeIndex 80, workWindow.spray SMOKE_RESTRICTED, forecast[0].spray SMOKE_RESTRICTED
get_spray_stop_status:  workWindow.spray SMOKE_RESTRICTED
get_field_microclimate: workWindow.spray SMOKE_RESTRICTED
get_field_status:       workWindow.spray SMOKE_RESTRICTED
manage_work_windows read: smokeIndex 80, smokeMarginalIndex, lightningProbability, restartDelayHours, windows.spray SMOKE_RESTRICTED
plant_field / fertilise_field (closed seam): SMOKE_RESTRICTED
```

Fresh-session day-1 read matches `workWindowForDay(seed, 0, 1)` (seam seeded in
`createRun`). The eight failures observed in
`tests/unit/engine/scheduler-gate.test.ts` are pre-existing and unrelated
(`field.trafficable` fixture vs `fieldWorkable`, and a canonical-JSON `undefined`
crash in `assertStandingReloadRoundTrip`); no work-window assertion fails.
