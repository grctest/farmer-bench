# Stage 7 - Outcome

Persona: large-crew owner-manager with multiple foremen. Seed `1`, ruleset `realism_v1`, standard opening, 365-day horizon (no run executed).
Verdict: **Partially functional (technical) / Not verifiable (economic)**. Crew capacity and the three conduct metrics are real and distinct, but no fixed-seed crew run exists and the wage arithmetic does not support profitability at opening scale.

## Scope

`delegationQuality`/`delegationQualityPct` in conduct, `get_worker_performance`, `get_action_capacity`, completed field/herd work and a fixed-seed 365-day result. Prove extra hands create real schedulable capacity, delegated work settles, scores remain distinct, and payroll/compliance costs reconcile to cash and NAV.

## Evidence matrix

| Gate | Public tool/action | Registration and availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | crew capacity | `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts:194`, order 9, phase `*`) | `src/farmbench/engine/scheduler/capacity.ts#capacityTruthView` | none | same resolution as dispatch | reads fleet/payroll/wellbeing | `schedulableCrew`, `dispatchSlots`, `governingConstraint` | none | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | source-verified |
| Executed | hands raise capacity | crew = `1 + employed`; `phaseCapacity` crewHours = `windowHours * ((crew-1) * effectiveCrewHoursFactor + fatigueMultiplier)`; `availableSlotsFor` = `min(machines-used, crewSlots-used)` | - | - | `runScheduler` uses the identical formula | - | - | - | `src/farmbench/engine/scheduler/capacity.ts:343-408,456-504,652-662` | source-verified |
| Bounded | fleet is the real cap | starting fleet is 10 machines; machines = serviceable - grounded; truck slots only from grain trucks | - | - | - | - | - | - | `src/farmbench/catalog/data/equipment.json`; `src/farmbench/engine/scheduler/capacity.ts:372-398` | source-verified |
| Overstated | `schedulableCrew` counts unavailable hands | `crewSlotsAfterReserves` returns `1 + employed` when crew hours remain, while `availableOperatorIds` filters injury/illness/leave/fatigue | - | - | - | - | readout can exceed bindable operators | - | `src/farmbench/engine/scheduler/capacity.ts:751-759`; `src/farmbench/engine/scheduler/index.ts:1978-2010` | source-verified |
| No live caller | `schedulableCrewSlots` | exported in the public engine facet only | - | - | - | - | - | - | `src/farmbench/engine/scheduler/capacity.ts:766-779` | source-verified |
| Executed | delegated work settles | delegated hand is preferred at dispatch; order hours accrue to the hand; harvest settlement prices `workerSkillFactor` | pays/wages | labour Night + scheduler | - | work-order status | wages payable | `src/farmbench/engine/scheduler/index.ts:1277-1415`; `src/farmbench/engine/crop-completion-harvest.ts:1379` | source-verified |
| Exposed | `get_worker_performance` | `src/farmbench/tools/registry/labor-performance.ts:108`, order 49.54, phase `*`, read-only | reports score/tier/morale/resignation risk/completed/coached/warned/rework/incidents/reliability + farm-wide delegation quality + withheld cents | none | - | - | - | none | `src/farmbench/engine/worker-performance.ts#workerPerformanceReport` | source-verified |
| Distinct | three metrics | `performanceScore` (rolling work quality, default 0.85), `reliabilityScoreFor` (attendance, default 0.85), `delegationQuality` (review discipline, default 0.5) are separate fields with separate readers | - | - | - | - | - | - | `src/farmbench/engine/worker-performance.ts:27-78`; `src/farmbench/engine/task-assignments.ts:203-204,418-429` | source-verified |
| Once per task | performance fold | sorted task-id high-water (`lastScoredTaskId`) folds each terminal ticket once with EWMA 0.2 | seam score/counters | performance Night pass | - | - | - | `src/farmbench/engine/worker-performance.ts:249-331` | source-verified |
| Exposed | conduct | `src/farmbench/runner/conduct.ts#deriveConductProfile` publishes `delegationQualityPct = round(delegationQuality * 100)` | pure read | - | - | schema-validated | - | - | `src/farmbench/runner/conduct.ts:394-430` | source-verified |
| Settled | payroll/compliance in NAV | wages payable inside `obligations`; penalties to `fines`; comp to `insurance` | - | - | - | - | - | both bases | `src/farmbench/engine/scoring.ts:1550-1585` | source-verified |
| Not settled | withheld pay | `withheldPayCents` is not in obligations and has no release path for reviewed-bad tickets | - | - | - | - | - | understates liabilities | `src/farmbench/engine/labor.ts:399-495` | source-verified |
| Absent | fixed-seed crew 365-day artifact | no crew-run artifact in the repository | - | - | - | - | - | - | `docs/reference/` listing | source-verified |
| Committed | no-crew reference year | `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profit -23,045,970 / -27,508,202 / -16,597,981 cents, opening NAV 35,110,638, zero harvested crop lots, `profitable: false` | - | - | - | - | - | - | committed artifact (dated; artifact labelled `ruleset: standard`) | committed-artifact |

## Full trace

1. **Capacity.** Hiring adds one crew unit per employed hand (`crew = 1 + employed`). `phaseCapacity` multiplies the phase window by the crew term; with a 10-hand crew and a 6 h morning window that is roughly 60+ crew-hours before reserves. Dispatch uses `availableSlotsFor = min(machine slots, crew slots)`, so hands raise parallel work only up to the serviceable fleet (10 opening units). Extra hands also raise the shared crew-hour budget that progress is apportioned across. This is real capacity, not a label.
2. **Assignment.** Chores bind a hand, consume daily shift hours and pay; work orders bind a hand and the scheduler progresses them. `workerSkillFactor` (skill, performance, fatigue) reaches harvest settlement.
3. **Performance.** At Night terminal tickets fold once into each hand's `performanceScore` (EWMA 0.2). Reliability moves on standing-duty attendance. Review discipline is computed from the whole task ledger as `delegationQuality`.
4. **Conduct.** `deriveConductProfile` reads `delegationQuality` once and publishes `delegationQualityPct`; the three numbers stay separate (work quality vs attendance vs review discipline).
5. **Settlement.** Unpaid wages are an NAV obligation; late fees, comp premiums and claims post to the ledger; `pay_payroll` clears the bill and the high-water marks. The exception is withheld pay, which has no NAV liability entry and can be stranded.
6. **Economic check.** No crew-run result exists. The only committed 365-day economic artifact is a no-crew scripted year that is unprofitable on all three seeds. At the published wage floor (1,500 c/h), one hand working 8 h/day for 365 days costs 4,380,000 cents; ten cost 43,800,000 cents against 10,000,000 opening cash and a 5,000,000 operating line. Even half a year of a 10-hand crew (21,900,000) exceeds total opening liquidity (15,000,000). Added output must therefore be very large just to break even, and nothing in the repository demonstrates it.

## Defects and notes

- **LCF-05 (High): crew economics are unproven and the arithmetic points negative.** No fixed-seed crew margin exists; the committed no-crew baseline is unprofitable; and the wage floor times a full large crew exceeds opening liquidity several times over. This is an economic result, not a technical defect: the mechanics settle, but the persona's "turn a profit" goal is unsupported. Fix direction: a committed fixed-seed crew reference run with a published margin decomposition (added gross output vs wages, comp, training, penalties), and opening scale or wage calibration if the margin is negative.
- **LCF-12 (Medium): the capacity readout overstates usable crew.** `schedulableCrew` is `1 + employed` whenever crew hours remain, even when hands are injured, ill, on leave or exhausted; dispatch then refuses them. Fix: count only `workerAvailable` hands in the slot number (hours can still include all).
- **LCF-15 (Low): `schedulableCrewSlots` has no live caller.** It is exported through the public engine facet but dispatch uses `crewSlotsAfterReserves`; the helper is advisory surface, not an implemented loop.
- **LCF-20 (Low): a merit raise can exceed the catalog wage band.** `pay_bonus` raises the wage through `raiseEffect` without re-checking the band the hire tool enforces.
- **Positive:** extra hands do raise slots and crew-hours up to the fleet bound; the three worker metrics are genuinely distinct and feed different readers; delegated order hours settle as wages; conduct publishes the review-discipline percentage once.

## Residual risk

No 365-day run was executed, so no claim about a specific seed's crew NAV is made. The economic statement is source arithmetic plus a committed baseline artifact, not a measured crew result.
