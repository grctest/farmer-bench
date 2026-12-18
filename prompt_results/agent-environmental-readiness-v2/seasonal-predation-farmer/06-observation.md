# Stage 6 - Observation

Do risk bands, introductions and hygiene alerts surface before losses land?

## What works (source-verified)

- Each herd record in the observation carries the engine predation band, the
  measured avoided-risk percentage, recovery step codes, days to the selected
  predator's peak and the lifetime event count
  (`src/farmbench/engine/observe-views.ts` at ~4288-4298;
  `src/farmbench/engine/observe.ts#HerdObservation` at ~1442-1446).
- `manage_predation action=risk` publishes the full engine view per registered
  herd, and `action=status` publishes the seam record and the predation alerts
  (`src/farmbench/tools/registry/predation.ts` at ~122-164).
- Predation alerts cover low bedding, high pest count, overdue hygiene,
  uncollected carcasses with a remaining deadline, and the last three kill or
  injury events (`src/farmbench/engine/predation.ts` at ~1075-1177). They reach
  the observation tail (`src/farmbench/engine/observe-views.ts` at ~5066).
- The dead-stock alert carries the hours remaining and an enabling tool, and the
  Night overdue gate emits one idempotent `DEAD_STOCK_OVERDUE` notice per herd
  per day with `manage_predation`
  (`src/farmbench/engine/predation.ts` at ~1009-1049, ~1138-1154).
- The `predation:risk` alert fires on range housing after recorded events with
  `move_herd` as the enabling tool
  (`src/farmbench/engine/observe-alerts.ts` at ~1824-1835).
- Pasture condition on the risk card is copied verbatim from the environment
  read rather than recomputed (`src/farmbench/engine/predation.ts` at ~665-690;
  `lat.md/environmental-systems.md`).

## What is broken or missing for an AI agent

- **Two different bands under the same name (Medium, `PF-4`, prior M1).**
  `get_herd_status` derives `predationRiskBand` from lifetime event count
  (`src/farmbench/tools/registry/foundation.ts` at ~688-693), while the
  observation derives it from `predationRisk`. A guarded herd with three old
  events reads `high` forever in one tool and `low` in the prompt; a clean herd
  at peak reads `low` in one and `high` in the other. The `predation:risk`
  alert uses the event count too.
- **No realized-loss field (Medium, `PF-3`, prior H1).** The observation has no
  predation-loss cents, kill/injury head or cause. An agent cannot sum losses by
  cause or test whether a guard paid from structured reads
  (`src/farmbench/engine/observe.ts` at ~1402-1446).
- **Kill alerts repeat forever (part of `PF-2`).** `predationAlerts` takes the
  last three events with no age filter (`src/farmbench/engine/predation.ts` at
  ~1155-1174). After the event cap is reached, a year-old kill keeps raising a
  high-severity alert every round.
- **No seasonal-band alert.** Nothing names an approaching peak or a band
  crossing; the only risk alert is history-based
  (`src/farmbench/engine/observe-alerts.ts` at ~1824-1835). The agent must read
  `daysToPeak` itself, and it is negative after the peak.
- **`daysToPeak` does not wrap (Low, `PF-13`, prior L1).** It is
  `peakDay - clock.day` (`src/farmbench/engine/predation.ts` at ~677-678) and
  is published directly (`src/farmbench/engine/observe-views.ts` at ~4295).
  Only the current worst predator is shown, and `nightlyRiskPct` is absent from
  herd detail.
- **Notice hints are missing (Low, `PF-15`).** The `PREDATION_EVENT` notice
  (`src/farmbench/engine/predation.ts` at ~996-1007) and the `FOX_RAID` notice
  (`src/farmbench/engine/livestock-tick-helpers.ts` at ~52-62) are not in
  `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts` at ~4406+), so
  they reach the agent without an enabling tool. Kill/injury alerts carry
  `requires` but not `enablingTool` (`src/farmbench/engine/predation.ts` at
  ~1155-1174).
- **Hygiene age breaks at the year boundary (Low, `PF-12`).** `lastHygieneDay`
  has no year, so the 14-day overdue alert can be silent for most of the next
  year (`src/farmbench/engine/predation.ts` at ~813, ~1126-1137).

## Fix

Delete the event-count band and have `get_herd_status` and the range alert read
`predationRiskView`. Publish a structured `predationLoss` block (cause, kill and
injury head, cents, year/day) sourced from settlement. Prune or age-gate event
alerts. Add a band-crossing alert that names `manage_predation`. Wrap
`daysToPeak` and publish `nightlyRiskPct`/`peakDay`. Map `PREDATION_EVENT` and
`FOX_RAID` to an enabling tool and set `enablingTool` on the remaining alerts.
Stamp hygiene on an absolute day.

## Verdict

**Better than the previous audit (band, protection and recovery are exposed),
but still under-observable at the exact point that matters: realized loss and
one consistent risk number.**
