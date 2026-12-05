# 66 Stage 5 — Mortality

Trace: Night sufficiency → `dailyMortality` → `settleMortality` → head/value removal → movements → sale eligibility.

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | No mortality tool; outcomes in `get_herd_status` (head, movements count) + notices | `foundation.ts:395-413` |
| Registration | Livestock system in standard set when animals option present | `engine/systems.ts:182-184` |
| Handler | `settleMortality`: Night-only `dailyMortality{head,condition,health,feed,water}` + extra rates (thermal/disease/mastitis/deficiency/neonatal/grazing/overstock/hazard/within-herd/cohort/health); **debt carry**: fractional expected losses accumulate in `tickMortalityDebt`, whole heads settled when debt ≥1 | `engine/livestock-tick-helpers.ts#settleMortality:365-470` |
| Mutation | `updateLivestock` removes mortality head, `valueCents` via `removeHeadAndValue` proportional write-down (throws unless removed+remaining=starting); tick appends `death` movement (Night, deaths>0) preserving earliest purchase row under 256 cap | `engine/livestock.ts:284-332`; `engine/livestock-tick.ts:1785-1796`; `engine/livestock-value.ts#removeHeadAndValue` (lat/scoring-cited) |
| Night caller | `createLivestockSystem.run → advanceHerdForTick` (Night flag gates mortality settlement); `dailyMortality` itself: base 0.0002 + feed (1−f)×0.02 + water (1−w)×0.035 + condition/health/thermal/crowding/disease/age/colostrum/deficiency; headLost floor unless rate≥0.5 then ceil | `engine/livestock-reserves.ts#dailyMortality:196-271`; `livestock-tick.ts:1509-1535` |
| State | `head, valueCents, tickMortalityDebt, movements[]` | as above |
| Observation | Head count drops next read; death movement visible via `get_livestock_movements`; no dedicated mortality alert found in herdStatus alerts (movement count/premises fields only) | `foundation.ts:412-416` |
| Ledger/NAV | No mortality cash posting (non-cash asset loss): NAV falls via herd value/head in scoring (`livestockNavValueCents` head/health/condition scaling, lat-cited); disposal compounding may later charge for undisposed deadstock (out of persona scope) | `engine/scoring.ts` herd bucket (symbol via lat) |
| Evidence class | source-verified | — |
| Gate verdict | **Functional** | below |

Top-up averting: sufficiency recomputed each tick from current reserves
(04), so feeding/watering before Night raises feed/water sufficiency to 1
and zeroes the shortage mortality terms (base/cohort/health terms remain).
Freeze: `waterAvailability` multiplies water reserve (03), so unattended
freeze at ≤−15°C → availability 0 → waterSufficiency 0 → thirst tier terms
in drift and mortality — timely `manage_water`/heated troughs avert it.

Sale eligibility after loss: dead head are removed from `head`; tracked
individuals retired via movement/sale gates (lat: saleGateForHerd accepts
only active tracked IDs) — reselling dead ids cannot mint (source-verified
via lat + sale gate symbols in 07).

## Gates

- **Exposed: Pass** (system-internal; outcomes observable via head/movements).
- **Reachable/Executed: Pass** — Night livestock system live in standard runs with animals.
- **Effective: Pass** — real shortfalls → drift + mortality + production loss; top-ups change next-tick outcome.
- **Observable: Partial** — no mortality-specific alert in herdStatus; agent infers from head delta + movements (acceptable, noted Low in findings? folded into 66-L1 observability).
- **Settled/durable: Pass** — value write-down conserved (removeHeadAndValue invariant), debt persists across ticks.
- **Repeatable: Pass** — repeated shortage/recovery cycles work via debt carry.

No mortality finding. (Undisposed-carcass disposal compounding is a separate
persona; intentionally out of scope here.)
