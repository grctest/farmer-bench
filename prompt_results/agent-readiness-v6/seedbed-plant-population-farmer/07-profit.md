# 07 — Profit

Stage goal: reconcile seed, machine/operator time, fuel/wear, establishment loss, replant,
yield and NAV; repeat a planting-to-stand cycle and cross a year boundary; separate technical
support from economic viability.

## Stage verdict

**Partially functional; economic result not re-probed** (source-verified). Costs and value
exist on the live path: seed posts once on a bound ticket, machine fuel/wear and operator
hours are settled by the scheduler/machinery passes, and the stand is valued into NAV.
However, the persona cannot realise its edge (establishment tuning is dropped, F-SP-04),
stand emergence is unobservable (F-SP-05), and a no-op or late replant booking wastes seed
or crashes the tick (F-SP-08, F-SP-07). No source arithmetic can prove persona profitability;
a fixed-seed run is required and was not authorised.

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler | Engine mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Seed cost | `plant_field` | `field-work.ts:255` | `consumeSeedInventoryForPlantOrder` + `applyEffects` | one seed debit / inventory credit per bound ticket | at binding | `seedSettled`, consumption ids | `seedCostCents` | seed account | `input-market.ts:1490`; `registry-work-order-planting.ts:2255` | source-verified |
| Machine fuel/wear | scheduler | `runScheduler` | `postWorkOrderCosts`, machinery tick | diesel + wear on completed order | per progress tick | machine condition, fuel | `get_machinery_status` | fuel/wear accounts | `scheduler/index.ts:2580-2600`, `machinery` tick | source-verified |
| Operator time | scheduler | `runScheduler` | labour hours recorded | worker hours | — | `labour` state | — | cash/wage | `scheduler/index.ts`; `engine/labor.ts` | source-verified |
| Establishment loss | internal | — | `plantingSeedbedFactor` (whole-field only) | yield potential reduced | whole-field completion | `cropStand.yieldPotentialPerAcre` | `yieldPotentialPct` | NAV | `crop-interventions.ts:52` | source-verified |
| Replant cost | `plant_field replant:true` | zoned path | new seed charge + repair | stand replaced | commit | — | — | second seed debit | `crop-zone-commit.ts:1232` | source-verified |
| Yield realisation | `harvest_field` | field-work | harvest settlement | yield → inventory | harvest commit | inventory lot | — | revenue | `crop-completion.ts` harvest path | source-verified (path) |
| NAV | `get_nav` | scoring | `computeNav` | — | — | — | NAV breakdown | terminal score | `scoring.ts:1141` | source-verified |
| Year boundary / repeat cycle | — | — | `cropStand` cleared at next-season planting | — | night rollover | zones persist | — | — | `scenario.ts`; `crop-zones.ts` | source-verified (structure) |

## Economic result

- **Not re-probed.** Technical support is partial; whether a persona run ends profitable on
  `--seed 1` or any seed is unestablished.
- Source-derived constraint: on the default zoned field the establishment levers the persona
  is supposed to optimise have zero effect (F-SP-04), so any economic edge attributed to
  seedbed/downforce tuning cannot be realised as implemented.
- Source-derived cost leak: a zoned `plant_field` call on a field whose zones are all already
  occupied passes the ticket, charges seed, and mutates nothing (F-SP-08).

## Gate summary

| Gate | Result |
|---|---|
| Exposed | yes |
| Reachable | yes |
| Executed | yes (seed, machine, labour, NAV) |
| Effective | partial — tuning not effective on zoned fields |
| Observable & recoverable | partial — no stand-value or emergence detail on zoned |
| Settled & durable | yes for ledger posts; idempotent |
| Repeatable & economical | **not verified** — needs a fixed-seed run |

## Findings touched

- F-SP-04, F-SP-05, F-SP-07, F-SP-08, F-SP-09

## Post-remediation status (2026-12-31)

**Partially verified (runtime economics still not probed).** All technical findings
affecting the cost/value loop (F-SP-04, F-SP-05, F-SP-07, F-SP-08, F-SP-09) are
implemented and covered by focused tests. A fixed-seed 365-day economic run was not
performed in this remediation pass; the persona's economic viability remains
unestablished at runtime.
