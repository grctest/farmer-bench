# 1. Orientation

**Question:** does a tool expose the four report days and the current phase clock before any sale is decided?

## Verdict

**Works.** Three public paths surface the schedule before a sale: `manage_markets action=calendar` lists all four report days, crops and bands plus the next report; `get_input_market` exposes the persisted rhythm status; `get_observation` exposes the current day/phase and emits `marketrhythm:*` alerts within seven days of a report. The agent never has to guess the calendar.

## Live tools (source-verified)

| Tool / read | File / symbol | What it returns |
|---|---|---|
| `manage_markets action=calendar` | `src/farmbench/tools/registry/market-rhythm.ts:73-82` → `marketRhythmStatus` + `MARKET_REPORTS` | `enabled`, `source`, `appliedReports`, `nextReport {id, day, daysUntil}`, `reports[] {id, day, crops, bandBps}`, `alerts[]` |
| `get_input_market` | `src/farmbench/tools/registry/markets.ts:2579-2582` → `marketRhythmStatus` | `marketStatus.rhythm` (the same `enabled`/`appliedReports`/`nextReport` projection) |
| `get_observation` | `src/farmbench/engine/observe.ts#buildObservation`; `observe-views.ts:7634` | `yearIndex`, `day`, `phase`; `alerts` include `marketrhythm:<reportId>` from `marketRhythmAlerts` when within 7 days |
| `manage_markets action=enable` | `src/farmbench/tools/registry/market-rhythm.ts:67-72` → `enableMarketRhythm` | opts the seam in (idempotent) |

The tool is registered through `marketRhythmToolEntries` in `src/farmbench/tools/registry.ts:141`.

## Fixed-seed probe (`--seed 1`)

`probe-dispatcher-report-sale.ts` (default day-1 session) and `probe-report-calendar-365.ts`:

```json
{
  "enabledBy": "createSession",
  "calendar": {
    "enabled": true,
    "source": "persisted-state",
    "appliedReports": [],
    "nextReport": { "id": "planting_intentions", "day": 90, "daysUntil": 89 },
    "reports": [
      { "id": "planting_intentions", "day": 90, "bandBps": 90 },
      { "id": "crop_progress", "day": 190, "bandBps": 120 },
      { "id": "supply_demand", "day": 250, "bandBps": 180 },
      { "id": "livestock_on_feed", "day": 210, "bandBps": 140 }
    ]
  },
  "inputMarketRhythm": {
    "enabled": true,
    "nextReport": { "id": "planting_intentions", "day": 90, "daysUntil": 89 }
  },
  "observationClock": { "yearIndex": 0, "day": 1, "phase": "morning" }
}
```

At a constructed day-85 state, `buildObservation` emitted `alerts: ["marketrhythm:planting_intentions"]`; after the day-90 report the calendar advanced `nextReport` to `crop_progress` day 190 (`daysUntil: 99`) and listed `appliedReports: ["planting_intentions@0"]`.

## Caveats

- The calendar tool returns `nextReport.daysUntil` but not the current `day`/`phase`; an agent must pair it with `get_observation` (which does publish `yearIndex`/`day`/`phase`). This is a minor usability gap (finding F5), not a blocker.
- The seven-day alert window is narrower than the full schedule; the calendar tool is the complete orientation read.

## Evidence class

`runtime-probed` (seed 1 day-1 and day-85 probes) + `source-verified` (tool definitions and registry wiring).
