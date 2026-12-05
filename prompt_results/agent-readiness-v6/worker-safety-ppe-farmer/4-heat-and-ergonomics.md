# Stage 4 — Heat and ergonomics

Gate verdict: **Partially functional** (source-verified).

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `set_worker_schedule` | labor order 48, M/A/E | inline | shiftHours, timeOffDays, housing | Night fatigue/injury | labour.workers | OK + workerId | none | tools/registry/labor.ts:967-1049 | source-verified | Partial (shiftHours unbounded) |
| task assignment (work orders) | scheduler/activation | order hours accrue per phase tick | — | `dailyLaborCycle` at Night | payAccrued, fatigue | strainExposure (stage 1) | overtime premium accrual | engine/labor-system.ts:158-190, 884-921 | source-verified | Pass |
| `rest_worker` | labor order 47.05, available if employed worker | timeOffDays = ceil((fatigue−89)/12) | worker.timeOffDays | Night sheds 12/rested night (per description; fatigue recovery in labor.ts) | labour.workers | enablingTool delegate_work_order | none | tools/registry/labor.ts:790-838 | source-verified | Partial |
| `rest_until_fit` | labor order 47.1, available only if owner unavailable | dispatcher-owned sleep | advances days via Night cascade | `advanceSleepDays` | ownerInjury recovery | recovery guidance | sick pay accrual in Night | tools/registry/labor.ts:840-884; runner/dispatcher.ts:1517-1570 | source-verified | Pass w/ notes |

## Trace

- **Heat:** `heatInjuryFactor` = 1 + 0.08·max(0, tMax−32)
  (engine/safety-system.ts:73–76). Night worker roll multiplies
  `safetyIncidentRate(...) * heatFactor` (labor-system.ts:269–271) with
  heat from live `weatherForStateRead` (1105–1114) — settlement authority is
  correct. Ergonomic path is *not* heat-multiplied (separate draw,
  254–267) — acceptable. Orientation mismatch is stage 1's finding
  (dailyWeather vs weatherForStateRead).
- **Ergonomics:** `ergonomicInjuryRate` (safety-system.ts:24–39): zero until
  6h, then 0.00008/hr·(1+fatigue/100)·ppe·(0.75 if certified), cap 0.002.
  `rollInjury` (labor-system.ts:235) requires ≥6h (ergonomic) / ≥8h
  (incident), certified halves base rate and cuts ergonomic, serious if
  uncertified + fatigue>60. Hours authority: Night `approxDayHours` from
  `dailyLaborCycle.cappedHours` or accrued pay (1101–1104) — real booked
  hours, not caller labels. **Effective pass.**
- **Rotation reality check:** there is no rotation tool; rotating crews
  reduces a given worker's booked hours only if the agent actually binds
  different operators to orders. `set_worker_schedule` can shorten
  `shiftHours` and set `timeOffDays`, but:
  - `shiftHours` is written via `numberArg(input,'shiftHours',worker.shiftHours)`
    (labor.ts:1013) with **no range validation** — hire enforces (0,12]
    (491–497) but schedule accepts 0, negative, or huge values (source-verified
    by reading the handler; `numberArg` returns any finite number).
    `dailyLaborCycle` caps booked hours at 1.5×shiftHours, so a huge shift
    inflates the cap and a 0/negative shift makes cap 0. Medium.
  - `timeOffDays` only ever *increases* (`timeOff > 0 ? {timeOffDays} : {}`,
    1014) — cannot be cleared back to 0 through this tool, and setting it
    does not itself shed fatigue (Night does, 12/night per rest_worker text).
  - `rest_worker` computes restNights from fatigue−89: a worker at fatigue
    50 (already dequeue-prone) gets `ceil(−39/12)` → max(1,…) = 1 night even
    though description implies recovery targeting (817). Harmless but blunt.
- **Fatigue recovery:** Night applies fatigue gain via
  `fatigueGainForHours(cappedHours)` in dailyLaborCycle (168–171) and rested
  recovery elsewhere in labor.ts (not fully traced — description-verified
  only for the 12/night figure). Owner side: `advanceOwnerWellbeingTick`
  (labor-system.ts:437) runs on both hired and owner-only paths (925, 1423)
  and consumes owner exposure (612) — the prompt's historical WSP-8 claim is
  consistent with current source (labelled source-verified here, not on the
  historical note's authority).
- **`rest_until_fit`:** handler is nominal (returns guidance, labor.ts:873–882);
  the dispatcher intercepts at 1517, clamps sleep to horizon, advances real
  days, clears failure/idempotency maps, rejects `dry_run`. Availability is
  correctly owner-unavailable-only (846–850) and hired-worker misuse returns
  `TOOL_NOT_AVAILABLE` + enablingTool `rest_worker` (863–872). Note: with
  `recoveryDaysRemaining` >30 the wake clamp `min(30,…)` (1543) reports
  `clampedToDays` — recoverable by re-calling. Pass.
- **Blocked capabilities:** owner injury blocks tools via
  `requiredOwnerCapability` (dispatcher.ts:1229) with alternatives +
  recovery day — observable/recoverable pass for owner; hired injured
  workers simply fail assignment upstream.

## Gate summary

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ (live temp + booked
hours drive rolls) · Observable — partial (orientation heat authority) ·
Settled ✓ · Repeatable — rest paths work; unbounded shiftHours is the
repeatability defect.
