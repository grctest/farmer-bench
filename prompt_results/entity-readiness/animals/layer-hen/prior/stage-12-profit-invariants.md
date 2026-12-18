# Stage 12 - Profit, invariants and repeatability

Probe basis: seed 1, ruleset `realism_v1`, default opening, 365-day horizon.
Runtime behavior **not re-probed**.

## What is claimed

A fixed-seed 365-day layer year must reconcile starter purchase, feed and
water, bedding, vet and routine chores, daily egg dozens, culled spent hens,
manure and receivables to NAV; a second cycle must prove molt, seasonality and
lifecycle memory are durable; guard paths (over-cap purchase, stale bedding,
HPAI, active-withdrawal sale) must fail safely; `runTick`, `buildObservation`,
`postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants` must show the
flock, products and receivables surviving the next tick and the year boundary.
Flock profitability must not be inferred from the scripted reference or one seed.

## Trace

| Element | Evidence |
| --- | --- |
| Tool / schema | The whole layer surface across stages 1-11; time is advanced by `end_phase`/`end_day` (`src/farmbench/tools/registry/clock.ts#clockToolEntries`) through the dispatcher. |
| Registration / availability | `runTick` is called by the runner's phase loop; tools are filtered by `availableToolsForState` each phase. |
| Handler | No single handler: the reconciliation is the composition of `buyLivestock`, `feedLivestock`, `collectLivestock`, `sellLivestock`, `sellLivestockProduct`, `advanceManureStorageNight`, `scoreFarmRun`. |
| Engine mutation | `src/farmbench/engine/tick.ts#runTick` advances the clock and runs the 16 canonical systems in order (`clock, climate, events, scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor, markets, supplyShocks, competitors, finance, scoring, observation`), then `assertSummaryInvariants` and `assertStateInvariants`. |
| Scheduler / Night caller | The livestock system each phase, the labor Night domain passes, and the finance Night pass (manure) all run inside `runTick`. |
| Persisted state / invariants | Whole `FarmState` (herds, cycle, inventory, ledger, finance, scheduled, work orders, notices, extended systems). `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`, 127) covers clock, unique ids, finance, livestock, poultry, predation, apiary contracts, food safety, market, ledger, compliance, scheduled items, work orders; `assertSummaryInvariants` (243) enforces ledger-cash parity every tick. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` (4013) projects fields, herds with `HerdDetailView`, alerts, deadlines, notices, cash flow, opportunities, and `poultryNextActions`; `observationPoultryNextActions` (4002) is the shared accessor. |
| Ledger / NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry` (150) rejects unbalanced postings and closed periods; `src/farmbench/engine/scoring.ts#scoreFarmRun` (1291) computes opening and terminal NAV on holding and forced bases via `collectRawSums` (766) and `forcedLiquidationBreakdown`, with `bankruptcyReason` overriding the outcome. |
| Exact source symbols | `src/farmbench/engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#collectRawSums`, `#bankruptcyReason`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `#assertSummaryInvariants`; `src/farmbench/engine/facade.ts#createRun`. |
| Evidence class | source-verified; economics also committed-artifact. |

## Reconciliation walk (source arithmetic, not a run)

For the opening 60-hen flock at catalog prices (illustrative, seed-independent
except weather/events):

- Egg revenue: 60 x 0.85 = 51 eggs/day = 4.25 dozen x 320 c = 1,360 c/day
  (lower for a registered flock: the 126-day age factor is 0.85, so about
  1,156 c/day until day 276 of maturity).
- Feed: 6.6 kg/day; the opening layer-ration lot is 76,000 c / 2,000 kg =
  38 c/kg, so about 251 c/day (x the 0.94..1.06 seasonal index).
- Bedding: 0.5 kg/head/day (x1.5 in winter) at 12 c/kg = 180-270 c/day.
- Vet / routine: CARE_TASK_SPECS vet 15,000 c per visit; pen cleaning 1,200 c;
  species chores 700-1,400 c each.
- Manure: 1.5 kg/day at 2 c/kg = 3 c/day, or field nutrient value.
- Spent hens: 60 x 150 c = 9,000 c at day 275 (live outlet), against a herd
  book value of 48,000 c that is written off.

So source arithmetic shows a positive operating margin before labor, but a
holding-basis NAV loss if the flock is culled at salvage because the opening
herd is booked at 5.3x its salvage value. The committed reference year
(`docs/reference/scripted-year-baseline.json`, ruleset `standard`, seeds 1-3)
records all three seed attempts as `completed` and unprofitable
(profit -23,045,970 / -27,508,202 / -16,597,981 c) with zero harvested crop lots:
that is whole-farm scripted-driver evidence, not layer profitability, and it does
not establish the flock either way. [committed-artifact]

## Evidence matrix

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | pass | whole layer surface registered. |
| Reachable | pass | opening flock plus cash. |
| Executed | pass (source) | `runTick` composes the systems; no runtime call made here. |
| Effective | partial | production, sales and manure are real; hatchery cost/value and the control zone are not durable/correct (LH-03, LH-04). |
| Observable / recoverable | pass | observation and specific codes. |
| Settled / durable | partial | summary invariants every tick, full hub at Night; ledger/NAV gaps in LH-04 and LH-17. |
| Repeatable / economical | not verifiable | a second cycle is structurally possible (multi-year clock), but no fixed-seed 365-day run was executed and no profitability is claimed. |

Stage verdict: **partially functional**; the economic result is **not established**.

## Findings touching this stage

- **LH-01 (Critical)**, **LH-03 (High)**, **LH-04 (High)**, **LH-08 (High)**,
  **LH-17 (Low)**.

## Runtime status

Not re-probed. A fixed-seed 365-day run through the public dispatcher is the
probe that would settle this stage; it was not authorized.
