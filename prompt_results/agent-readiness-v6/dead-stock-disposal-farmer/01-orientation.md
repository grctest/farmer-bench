# Stage 1 — Orientation

Verdict: **Partially functional**. Deaths, severity deadline, days-since-death,
would-be compounding charge, and an enabling tool are visible in observation
and `get_herd_status`; `get_waste_status` shows only collection, predation
status/alerts cover registered herds only, and the observation slice disagrees
with the compounding pairing on same-day and multi-death cases.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| `get_observation` disposal slice | observe `*` | `buildObservation` tail | none | per-round | movements + care tasks | `{herdId, deathDay, deadlineHours, disposed, daysSinceDeath, enablingTool:'manage_livestock'}` per herd (latest death only) | none | `engine/observe-views.ts:1076-1107` | Partial — DS-G2 |
| `get_herd_status` disposal preview | foundation 130 `*` | `herdStatus` | none | n/a | movements/care/health/disease | `disposalCompoundingPreview{deadlineDays:2, daysLate, wouldBeChargeCents, entericPressure}` | none | `tools/registry/foundation.ts:370-381,425`; `engine/livestock-husbandry.ts:1602-1636` | Partial — DS-03 residual |
| `get_waste_status` (collectionDay) | operations order 40 `*` | inline handler | none | n/a | waste collection stamps | collection due only — **no dead stock/inspection** | none | `tools/registry/operations.ts:82-162` | Partial |
| `manage_predation action=status` | predation order 95.4 `M/A/E` | inline switch | none | n/a | `herd.predation` (registered only) | herds with seam + `predationAlerts` (dead-stock countdown only if registered) | none | `tools/registry/predation.ts:140-164`; `engine/predation.ts:849-927` | Partial |

## Trace

- DS-02 confirmed in substance: slice fields match prompt note
  (`deadlineHours` severity-scaled via `deadStockDeadlineHours:336-346`,
  `daysSinceDeath` ordinal diff, `enablingTool`). Residuals (DS-G2, Medium):
  (a) only the **latest** death ordinal is represented — multiple deaths
  collapse to one row; (b) `disposed` = *any* dispose task with ordinal
  `>= deathDay` (observe-views:1084-1087), not paired-per-carcass, and it
  uses `>=` while compounding pairing requires `>` (stage 2) — the two
  surfaces can disagree the same day; (c) enabling tool is bare
  `manage_livestock` (no `action=dispose` — there is no such action; the live
  doors are `husbandry_task task=dispose` / predation `action=dispose`).
- Herd-status preview is paired correctly (`staleDisposalClock` →
  `pairedDisposalClear`) but labels the amount `wouldBeChargeCents` with a
  would-be note although Night compounding now always posts (stage 4) —
  DS-03 disclosure residual (Low). Its `deadlineDays` is the fixed constant 2
  (husbandry:1617) even when severity deadline is 24h/72h (stage 2).
- `predationAlerts` dead-stock countdown (`predation.ts:911-927`,
  `deadlineHoursRemaining`, enabling `manage_predation`) skips unregistered
  herds entirely (876-877 `continue`) — the majority path.
- Death visibility itself ✓: tick appends death movements unconditionally
  (tick:1783-1796 “even when the herd has never had a care task”).

## Gates

Exposed ✓. Reachable ✓ (phase-`*` reads). Observable: Partial (DS-G2,
unregistered-herd gap, waste-status gap).
