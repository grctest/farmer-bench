# Stage 07 — Daily chores (best and worst)

## Verdict

**Partially functional.** `manage_fish_pond` care is a real public action that
charges 500¢, restores 10 health, sets the ration and changes the Night
trajectory; the published `CARE_TASK_SPECS.pond` entry exists and the blocked
path is recoverable. However, care does not reserve worker capacity or write a
care ledger (F-09), and the `CARE_TASK_SPECS.pond` spec is not the authority
used by the handler (F-17).

## Evidence matrix

| Stage requirement | Public tool / action & schema | Registration & availability | Handler | Mutation | Scheduler / Night | Observation | Ledger / NAV | Exact symbol |
|---|---|---|---|---|---|---|---|---|
| Care action exposed | `manage_fish_pond` action `care` (default), `pondId`, `ration` | order 152.6, livestock, M/A/E, provider-visible | `careForFishPond(state, pondId, clock, ration)` | Health +10 capped 100; sets `ration`, `lastCareYearIndex/Day`; `ALREADY_CARED` if same pond-day | `advanceAquacultureNight` reads care recency (`<=3` days) and ration | `POND_CARE` notice; `POND_CARE_DUE` / `POND_HEALTH_ALERT` | `feed` debit / `cash` credit 500¢ (plan), 375 under, 750 over | `src/farmbench/engine/animal-enterprises.ts#careForFishPond`, `POND_CARE_COST_CENTS` |
| Care task published | `CARE_TASK_SPECS.pond` | `care.ts` record | — | label "Feed, water and inspect a fish pond", 1 h, 500¢, +10 health, duty `care` | — | — | — | `src/farmbench/engine/care.ts#CARE_TASK_SPECS` |
| Worker capacity bound | `careForFishPond` | — | Finds any `workerAvailable(worker,1)`; owner fallback if fatigue <90; **no reservation** | — | — | `WORKER_UNAVAILABLE` with `hire_worker` if neither | — | `careForFishPond` |
| Charge once | — | — | same-day `ALREADY_CARED` returns without posting | — | — | — | one posting | `careForFishPond` |
| Blocked/skipped recoverable | `manage_fish_pond` | — | if no worker/owner unavailable, `WORKER_UNAVAILABLE`; next visit does not pay a stale charge | Night continues mortality/health decay | `POND_CARE_DUE` / health alert | — | — | `careForFishPond`, `advanceAquacultureNight` |
| Care changes survival/growth | — | — | `caredRecently` adds +3 health/night; skipping drops −2/night; health<50 stops growth; health drives grade and stress | Night | survival/health/growthDays | status + alerts | — | `advanceAquacultureNight` |
| Care has option slack | `manage_fish_pond` | — | daily 500¢ vs every-3-days 500¢; best practice per published cost is every 3 days; brief says daily — cost is handled by the agent | — | — | — | — | `careForFishPond`, `advanceAquacultureNight` |

## Trace

1. `manage_fish_pond` dispatches `action=care` by default (anything not
   `aerate|treat|repair`). It reads `pondId` and `ration`, then calls
   `careForFishPond`.
2. `careForFishPond` refuses unknown, unstocked and same-day repeat ponds; it
   requires an available worker or a non-exhausted owner; then adds health +10,
   stamps the care day and charges the ration-scaled visit fee to `feed`/`cash`.
3. The Night tick's `caredRecently` check keeps health at +3/night for up to
   three days after the visit; without care, health falls −2/night (and further
   under water/disease stress), so growth stops once health <50.
4. `POND_CARE_DUE` and `POND_HEALTH_ALERT` surface the need for care; the
   `POND_CARE` notice is an informational record and does not grant another
   effect.

## Gaps

- **F-09 (Medium)** — no worker-hours capacity reservation and no per-pond care
  ledger. One worker's mere availability can cover every pond in the phase.
- **F-17 (Low)** — `CARE_TASK_SPECS.pond` is duplicated by hardcoded values in
  `careForFishPond`; the care path does not call `recordCareTask`.
- The published economical cadence is every 3 days because the `caredRecently`
  window lasts 3 days; a strict "daily care" brief is costlier but still
  economically positive in the ideal arithmetic.
- A blocked care action is recoverable (no charge on failure); skipped care
  causes durable, observable health/survival decline rather than a silent
  reset.
