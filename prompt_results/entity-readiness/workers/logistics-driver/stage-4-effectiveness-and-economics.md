# Stages 9-12: effectiveness, failure modes, observation, economics

Covers section-3 stages 9-12 for the `logistics` driver.

## Evidence matrix

| Stage | Public tool / action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 9 | `haul_load` -> `settle_elevator` | logistics entries | haul, settle handlers | grain to buyer storage, freight/queue/shrink/drying settled | dispatch | inventory, elevator settlements | ticket receipt, queue | `marketing`/`storage`/cash | `logistics.ts:939-1256`, `:1370-2100` | source-verified |
| 9 | delivery booking | `schedule_delivery` | booking handler | scheduled delivery slots | n/a | `state.scheduled` | `SLOT_FULL`, `OUT_OF_HOURS` | n/a | `logistics.ts:1262-...` | source-verified |
| 10 | no-show/injury/quit | passive | attendance, `rollInjury`, resignation | availability/pay changes | Night | worker fields | notices | withheld pay | `task-assignments.ts:531-568`, `labor-system.ts:212-276`, `:859-888` | source-verified |
| 10 | gate rejection | haul paths | load/activation gates | none (non-destructive) | dispatch | order intact | `PAYLOAD_EXCEEDED`, `GVW_BREACH`, axle code, `REGULATORY_BLOCK`, `DELIVERY_DEFERRED` | no freight posted | `crop-haul.ts:384-449`, `scheduler/index.ts:431-502`, `logistics.ts:1159-1192` | source-verified |
| 11 | worker/load observation | observe entry | `buildObservation` | none | reads state | n/a | skill, CDL/exemption, wage, fatigue, queued hauls, fuel, queue | n/a | `observe-views.ts:3018-3110`, `observe.ts:229-247` | source-verified |
| 12 | scoring/invariants | runner / Night | `scoreFarmRun`, `assertStateInvariants` | NAV/scoring | Night and year boundary | ledger, machinery, labour | score report | assets and liabilities | `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants` | source-verified (path); runtime not probed |

## Trace notes

- **The haul reaches real state.** `haul_load` moves the lot into buyer storage and `settle_elevator`
  applies drying, shrink, grade and mycotoxin dockage at the engine market price; caller price and
  basis are ignored (`logistics.ts:1543-1561`). Queue idle is posted in the same settlement
  (`:1905-1940`). Delivery slots are consumed only after the work order succeeds
  (`:1111-1133`).
- **Failure modes are specific and non-destructive.** The work order and booking stay intact on a
  rejected activation; the agent gets the gate's own code and an enabling tool
  (`logistics.ts:1159-1192`). A deferred load returns `DELIVERY_DEFERRED` without minting revenue
  (`:1577-1590`). Injury/quit remove availability but leave the load queued/reassignable.
- **Observation exposes why a haul is blocked.** Worker rows include `specialty`, `cdlExemptMiles`,
  `queuedHauls` with reasons and a suggested tool, fatigue and wage (`observe-views.ts:3018-3110`);
  machine fuel reserve is summarized (`observe.ts:229-247`).
- **Economics.** Wages accrue at the worker's band, settle once, and the freight/queue/fuel paths
  are source-verified. No 365-day season was run, so driver profitability is **not established**;
  hired-haul economics must not be inferred from CONTRACTOR rates or the scripted reference.
  Invariants and year-boundary persistence are implemented but were not exercised.

## Stage verdicts

- Stage 9: **Fully functional** (source-verified settlement and persisted truth; runtime not probed).
- Stage 10: **Partially functional** (specific failures, but LG-01/LG-02 can admit a wrong operator
  or an overweight soybean load).
- Stage 11: **Fully functional** (source-verified disclosure; the axle-code split is LG-03).
- Stage 12: **Not verifiable** for economics; durability paths are source-present.
