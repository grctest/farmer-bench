# Stage 11 — Death, disposal and disease failure

**Verdict: Partially functional (source-verified).**

Normal mortality, depopulation, control-zone sale blocks and invariant bounds
are live. HPAI is a state flag + operator response, not an automatic
depopulation (L-F1).

## Evidence matrix

| Gate | Public surface | Registration / availability | Handler → mutation | Night/scheduler | Persisted state | Observation / alert | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|
| Normal mortality | — | `dailyMortality` base 0.0002/day + cover/health/thermal/disease terms | `updateLivestock` reduces head, writes `death` movement; `advanceHerdDetail` retires per-head rows | `advanceHerdForTick` mission | `herd.head`, `herd.movements`, `individuals[].status` | attrition/death notices | value write-down | `engine/livestock-reserves.ts#dailyMortality`; `livestock-tick.ts` | source-verified |
| Deadstock disposal | `manage_livestock action=dispose` | care `dispose` task | records disposal; deadstock cannot be sold (`DEADSTOCK_NOT_SALEABLE`) | — | `care` / `disposal` state | rejection code | — | `care.ts#recordCareTask`; `livestock-sale-gate.ts` | source-verified |
| HPAI depopulation | `manage_livestock action=depopulate` | requires active reportable standstill and reason; `all:true` or explicit head | `depopulationPlan` from persisted value; remove head, remove herd at 0 | — | `state.livestock` shrinks/disappears | `DEPOPULATION_ORDER` notice | indemnity 50% `cash`/`gov_payments`; write-off | `livestock-reportable.ts#depopulationPlan`; `registry-livestock-followups.ts#depopulateFollowup` | source-verified |
| Control zone | all sale/movement paths | `insideControlZone` + `CONTROL_ZONE_BLOCK` | 6.2-mile zone blocks sales and movement | — | `herd.disease.controlZoneMiles` | rejection `CONTROL_ZONE_BLOCK` | no cash | `livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Depopulated cannot lay/sell | — | herd removed at 0 head; sale gate rejects missing/sold herd | `livestock.splice` / reduced head | tick | `state.livestock` | `remainingHead: 0` | — | `depopulateFollowup` | source-verified |
| Invariants | — | `assertStateInvariants` ran each tick (full on Night, summary every tick) | checks head/quantities finite/non-negative, poultry batch bounds, unique batch ids, planting/guardian-walk state | tick | state | throws TypeError | — | `engine/state/invariants.ts#assertStateInvariants`; `invariants-livestock.ts#assertPoultryState` | source-verified |
| Rejection is specific, non-destructive | — | sale gate codes | `DEADSTOCK_NOT_SALEABLE`, `QUARANTINE_BLOCK`, `CONTROL_ZONE_BLOCK`, `WITHDRAWAL_BLOCKED` | — | — | structured data | no pre-gate write | `livestock-sale-gate.ts#LIVESTOCK_SALE_GATE_CODES` | source-verified |

## Trace

1. Each Night `settleMortality` computes losses from
   `dailyMortality` (base 0.0002/day) plus cover, health, thermal, disease and
   overstock terms; `updateLivestock` reduces head and writes a death movement.
2. `advanceHerdDetail` retires dead individual rows (`isTrackedAnimal` filters
   `status: 'dead'`/`healthStatus: 'dead'`).
3. HPAI: the natural draw sets `severity:1` and a 6.2-mile control zone; the
   sale gate blocks live and product sales from the zone. `report_disease`
   issues standstill; `depopulate` removes the herd and pays 50% indemnity from
   persisted value, with `indemnityRate` caller input ignored.
4. `assertStateInvariants` (full hub) validated at Night and the cheap summary
   tier every tick.

## Findings

- **L-F1 (High)**: HPAI is not automatic. The natural draw does not remove the
  flock or zero egg accrual; the agent must call `report_disease`/`depopulate`.
- **L-F5 (Medium)**: the HPAI natural draw raises health/mortality only through
  the generic `diseasePenalties`; there is no explicit HPAI mortality surge.
