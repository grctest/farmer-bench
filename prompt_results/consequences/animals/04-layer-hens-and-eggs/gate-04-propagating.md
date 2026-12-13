# Gate 4 - Propagating

**Verdict: Pass with one bounded-detail caveat.** One sick bird reaches flock-mates through the shared herd disease state, litter and coop, and HPAI can force a flock-wide order. Above the sentinel cap, per-bird claims are bounded.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Introduce a diseased bird (buy), feed a hazardous lot, dirty litter, shared crew |
| Registration/availability predicate | Detail seam for per-head SEIR; otherwise aggregate prevalence |
| Handler | `advanceHerdDisease`, `advanceAnimalsSeir` via `advanceHerdDetail` |
| Engine mutation | `disease.withinHerdPrevalencePct`, `individuals[].healthStatus`, `materialVectorEpisodeIds`, farm `healthEpisodes`, `controlZoneMiles` on an ordered standstill |
| Scheduler/Night caller | Night tick; `livestock-detail-tick.ts:481` |
| Persisted state | `disease`, per-head status, vaccination records, material-vector ids |
| Observation/alert | `HERD_INFECTION`, `HERD_PREVALENCE`, `MATERIAL_VECTOR_EXPOSURE`, standstill status |
| Recovery action | Vaccinate, treat, quarantine, cull, depopulate |
| Buyer/disposal gate | QUARANTINE_BLOCK / CLINICAL_SICK / WITHDRAWAL / CONTROL_ZONE_BLOCK |
| Ledger/NAV settlement | Treatment, depopulation indemnity, evasion fine |
| Exact source symbol | `advanceHerdDisease` (`livestock-disease.ts:188`), `advanceAnimalsSeir` (`livestock-cohorts.ts:542`), `orderStandstill` (`livestock-reportable.ts:201`), `insideControlZone` (`:139`) |
| Evidence class | source-verified |

## Real links

- **Bird -> flock:** aggregate prevalence grows at a capped 2 pp/night and prices mortality; a per-head table moves animals healthy -> exposed -> infected -> recovered/dead under pen pressure (`livestock-cohorts.ts:542-610`).
- **Shared litter/coop air:** stale litter debits health and ammonia pressure rises when the herd carries the hygiene seam (`livestock-husbandry.ts:537-545,1919-1940`).
- **Shared crew:** chore capacity is bounded by `HERD_CHORE_PHASE_CAP` and crew hours, so one flock's work competes with another's (`herd-work.ts#recordDirectHerdChore`).
- **Egg lot and buyer:** a contaminated floor-egg lot is stamped `contaminated` and quarantined at creation (`species-husbandry.ts:426-432`), and the same lot is refused by `lotConsumptionBlock`.
- **HPAI:** a natural poultry draw exists under the shipped mode (`POULTRY_HPAI_ANNUAL_RISK = 0.001`, `poultryHpaiDrawEnabled: true`), and an operator `report_disease high_path_ai` persists the control zone, which blocks movement inside it (`insideControlZone`).
- **Depopulation order:** reaches the whole flock (`depopulationPlan`).

## Caveat

Above `FULL_INDIVIDUAL_TABLE_CAP` the flock is represented by sentinel samples plus a mean/std distribution (`livestock-cohorts.ts#ensureIndividuals`), so per-bird spread claims are explicitly bounded, not exact.
