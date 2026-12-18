# Stage 3 — Cutting and curing

**Persona/evidence header:** seed `'1'` (not dispatched), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. Evidence: `source-verified`. Runtime behavior was **not re-probed**; cured moisture/quality numbers below are source-derived from the shared cure step, not dispatched results.

**Stage verdict: Partially functional.** The mow/rake work orders are real, bound through `runScheduler`, and `advanceForageNight` has a live Night caller that cures windrows on the isolated `forage` stream with seeded weather and rain damage. The blocking gap is again the public schema (the agent cannot name `operation`/`fieldId`), plus a Low observation drift where the tool lists baled windrows.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| Exposed | **Fail** | `registry.ts#mutationToolArgKeys:391-413` drops `operation`, `fieldId`, `cropId`, `acres`; `registry-work-order-forage.ts#forageToolEntries` has no hand-written `inputSchema` |
| Reachable | Pass | `manage_forage#schedule` checks windrow/cut conflicts, blocks, and forwards to `createOperationWorkOrder` (`registry-work-order-forage.ts:53-224`); phase `M/A/E` |
| Executed | Pass (static) | `runScheduler` completes forage orders → `applyFieldOperationCompletion` (`crop-operations.ts:1641-1655`) → `applyForageWorkOrderCompletion` (`forage.ts:1310-1413`) |
| Effective | Pass (static) | mow mints a curing windrow; rake adds +2 quality; Night `advanceCuring` lowers moisture/adds rain hits/quality loss via `cureWindrowDay` |
| Observable / recoverable | Pass | `forageCutWindow`, `projectForageWindrows.cureAdvice`, `forageAlerts` ready/rain notices; blocked mow returns `PRECONDITION_FAILED` with the conflicting order id |
| Settled / durable | Pass (static) | windrow persisted in `extendedSystems.forage.fields` and bounded/validated by `assertForageState` |
| Repeatable / economical | Pass | one cut/year guard; re-mow refused, not double-paid |

## Evidence matrix

| Tool/action | Schema & registration | Availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation/alert | Ledger/NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_forage action=schedule operation=mow_forage` | single `manage_forage` entry, order 24.85, `field_work`, `M/A/E`; schema lacks operation/fieldId | windrow conflict check, `forageCutBlockReason` (stand/pasture/acres/year/cap) | `registry-work-order-forage.ts:66-123` → `createOperationWorkOrder` with `kind:'forage_field'` | `beginForageCut` mints `ForageFieldRecord` status `curing`, reduces `field.forageKgHa`/stamps `lastForageCutYearIndex` | `runScheduler` (`scheduler/index.ts:2583-2622`) → `applyForageWorkOrderCompletion` (`forage.ts:1321-1332`) | `extendedSystems.forage.fields`; `assertForageState` field checks (`invariants-extra.ts:1672-1693`) | cut window/cure advice from `projectForageWindrows`; `forage:rain:*` alert | none at mow (cost 0) | `src/farmbench/engine/forage.ts#beginForageCut` | `source-verified` |
| `manage_forage action=schedule operation=rake_forage` | same registration | requires an existing non-baled windrow; rejects `zoneId/zones`, mismatched `acres`/`cropId` | `registry-work-order-forage.ts:124-209` | rake completion `qualityPct = min(100, +2)` | `runScheduler` → `applyForageWorkOrderCompletion` (`forage.ts:1340-1352`) | updates windrow record | windrow projection quality | none | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` | `source-verified` |
| Night cure | no tool (automatic) | `extendedSystems.forage` present with work | `advanceForageNight` | `advanceCuring` per non-baled, non-cut-today windrow; seeded `dailyWeather(seed, clock.day)` | `runNightDomainPasses` (`labor-system.ts:536`), called once/night on both paths (`:628`, `:1174`) | windrow moisture/quality/rainHits/status persisted | `forage:ready:*`, `forage:rain:*` alerts | none | `src/farmbench/engine/forage.ts#cureWindrowDay`, `#advanceForageNight:786-791` | `source-verified` |

## Complete trace

A mow order is only created after `forageCutBlockReason` returns null (`forage.ts:409-468`): the field must exist, `cropId` must be a real forage id, acres finite/positive and ≤ the source acres (`field.acres` for a stand, `field.pastureAcres` for pasture), the source must have positive forage/stand, the stand must be non-failed with positive maturity×fitness, the field must not already be cut this crop-year, no non-baled windrow may already exist, and the 24-field cap must hold. A conflicting non-terminal `harvest` or `mow_forage` order is refused with `PRECONDITION_FAILED` naming the order (`registry-work-order-forage.ts:71-90`). `beginForageCut` sets initial moisture from seeded humidity (`68 + (RH-70)*0.25`, clamped 55–88), quality `baseQuality × standQuality`, `rainHits: 0`, `status: 'curing'`, and reduces standing forage by the mowed fraction (`forage.ts:511-546`).

Curing is one authority shared by tool and engine: `cureWindrowDay` (`forage.ts:571-597`) applies `drying = max(0,(Tmax+Tmin)/2 − 8)×0.45 + (100−RH)×0.12`, clamps moisture to 12–90, adds 9 points on rain days (`precipMm > 1`), increments `rainHits`, subtracts 6 quality per rain hit and 1 more when moisture > 30, and flips to `ready` at ≤ the safe-band ceiling (18% for alfalfa). `advanceCuring` calls this with `dailyWeather(seed, clock.day)`; `advanceForageNight` skips records cut on the current ordinal and baled records (`forage.ts:786-791`). `projectForageWindrows` runs the identical step against the 7-day forecast to estimate `daysToBaleWindow` (`forage.ts:651-661`), so the advertised cure advice cannot diverge from the simulation's own math.

The Night caller is live and single: `advanceForageNight` is invoked in `runNightDomainPasses` (`labor-system.ts:536`), which itself is called once in the owner-only branch (`:628`) and once in the hired-crew branch (`:1174`) — no double advancement. `FORAGE_TEST_TURNAROUND_DAYS` and RFV resolution also run in this pass (stage 5).

Failed-bale recovery: when `applyForageWorkOrderCompletion` cannot mint a lot, it emits a structured `FORAGE_BALE_BLOCKED` notice (`forage.ts:1256-1281`, `1378-1411`); `runScheduler` detects it, calls `requeueBlockedWorkOrder` and `reverseWorkOrderCosts` (`scheduler/index.ts:2624-2643`), leaving the windrow ready for rescheduling. That is an actionable recovery path, source-verified.

## Regression scenarios

- **Positive:** mow an emerged alfalfa stand on a dry day; advance 2–3 nights; `manage_forage action=status` reports `status:'ready'`, moisture in 15–18%, `cureAdvice:'ready to bale…'`, and `forage:ready:F-001` in alerts.
- **Negative:** a rain day (`precipMm > 1`) raises moisture by 9, lowers quality by ≥6, increments `rainHits` and delays `daysToBaleWindow`; a second mow of the same field in the same year returns `NO_FORAGE_STAND` with no new windrow.
