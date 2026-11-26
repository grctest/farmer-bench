# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable.** Source-derived arithmetic proves the pool is
physical and the rate ceiling holds, but no fixed-seed dispatcher probe was
authorized, so no runtime season or NAV result can be claimed. What *is*
source-verified is that the booked path can mint a stand without seed (CD-01)
and that a legacy call can burn cash with no effect (CD-10), so entity
profitability cannot be inferred from the 2800¢ reference rate or one seed.

## Persona anchors

Seed `1`, `standard`, day 1–365; a second 365-day season with the same seed.
The persona would reconcile quote → booking → penalty or honour → locked cost →
seed → stand → NAV, then repeat to confirm pool reseeding, standing and quote
history persist.

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Fixed-seed pool reseeds deterministically | source-verified | `contractor-capacity.ts#contractorPoolCrewDays` :98-106 (`uniform(seed,'contractors',...)`) | pass in source; no probe |
| Standing persisted across years | source-verified | `reputation.ts:119-151` | pass |
| Quote history persists | source-verified | quotes are pure functions of seed + week; no quote seam exists | pass as derivation, not stored history |
| Guard paths fail safely | source-verified | peak `CONTRACTOR_UNAVAILABLE`, `UNKNOWN_FIELD`, phase lock, below-quote, enabling rejection, no seed, cold soil, cancellation | mostly pass; Night path can throw (CD-01) |
| Invariants survive tick/year boundary | source-verified | `tick.ts:102-103` `assertStateInvariants`; `coop-system.ts:408-414` cross-year due comparison | pass where no throw occurs |
| NAV includes expense and stand/seed | source-verified | `ledger.ts:90`, `scoring.ts#scoreFarmRun`, NAV field/inventory lines | source-consistent; not runtime-probed |
| Economic viability of `drill` | not verifiable | no runtime probe; one seed and reference rate insufficient by prompt §2/§3 | Not verifiable |

## Full trace

| Trace element | Detail |
|---|---|
| Public tool/action + exact schema | Full public cycle: `get_contractor_market` → `hire_contractor(bookOnly/startDay)` → optionally `cancel_contractor_booking` → `plant_field` → `get_observation`/`get_financial_report` → `scoreFarmRun` at season end. |
| Registration / availability predicate | Stages 1, 4, 7, 11; all via `TOOL_REGISTRY` (`registry.ts:380-429`) and `availableToolsForState` :498-517. |
| Handler | `machinery.ts:894-1425`, `:1437-1503`; `registry-work-order-planting.ts:385-1123`; `coop-system.ts:402-515`. |
| Engine mutation | scheduled, workOrders, fields, inventory, reputation, ledger, cash. |
| Scheduler/Night caller | `tick.ts#runTick` :88-105; systems `systems.ts:157-199`; labor Night pass `labor-system.ts:582-614`. |
| Persisted state + invariants | All seams above; `assertStateInvariants` :102-103. Note: no dedicated invariant asserts a drill booking has a matching enabled plant work order. |
| Observation / alert | `observe.ts#buildObservation`; notices from `coop-system.ts:417-511`; `get_profit_levers` `custom_capacity` `profit-opportunities.ts:296-301`. |
| Ledger / NAV settlement | Contractor expense once at immediate use or Night; seed expense on enabling plant; cancellation penalty only on cancel. |
| Exact source symbols | `tick.ts#runTick`, `systems.ts#createStandardSystems`, `labor-system.ts#runNightDomainPasses`, `coop-system.ts#settleDueContractorBookings`, `scoring.ts#scoreFarmRun`, `state/invariants.ts#assertStateInvariants`, `contractor-capacity.ts#contractorPoolCrewDays`. |
| Evidence class | source-verified mechanics; **runtime-probed: none**. |

## Reconciliation template (source-derived, not executed)

For seed `1`, standing 50, week `w`, pool `P = max(1, round(20 × (0.85 + 0.3 × draw)))`,
booked share `s = clamp(exp(-0.5 × ((w-6)/3)^2) × (0.55 + 0.45 × noise))`,
`booked = round(P × s)`, `remaining = clamp(100 × (1 - booked/P))`,
`rate = min(7000, round(2800 × (1 + 1.5 × (1 - remaining/100)^2)))`,
quote per acre `= ceil(rate/10)`, locked cost `= ratePerAcre × acres`,
penalty `= round(lockedCost × 0.25)`, capacity factor `= 0.8 + score/250`.
No runtime result is asserted for this template.

## Repeatability caveats

1. A second season reuses the same seed/week draw (deterministic), but standing
   from season 1 carries forward only if the same state is continued; a fresh
   `buildStartingState` resets it to neutral.
2. The Night settlement's throw path (CD-01) means a "repeat" that books while
   any unrelated `plant_crop` order exists can abort the tick rather than reach
   terminal state.
3. No dispatcher probe was run, so guard-path survival at the harness boundary
   is source-inferred only.

## Related findings

CD-01, CD-02, CD-05, CD-10 (`scoreFarmRun` merely consumes whatever state these defects leave behind).
