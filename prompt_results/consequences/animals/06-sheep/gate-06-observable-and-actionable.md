# Gate 6 — Observable and actionable

**Verdict: Partially functional.**

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / schema | `get_herd_status` (care, withdrawal, minerals, wool), `get_species_status`, `get_observation`, `assess_copper_risk`, `get_herd_health_status`. |
| Registration / availability | Always available read tools. |
| Handler | `get_herd_status` (`livestock.ts`/observability) → `observe-views`; `get_species_status` → `speciesChoreAlerts`. |
| Engine mutation | Read-only; no state mutation. |
| Scheduler / Night caller | `observe-views` computes alerts on read; Night writes notices (`PADDOCK_PARASITE_LOAD`, `HERD_ATTRITION`, `HERD_PREVALENCE`). |
| Persisted state | Alerts computed from persisted `care`/`minerals`/`treatments`/`parasite`/`predation`/`wool`/`speciesDetail`. |
| Observation / alert | `get_herd_status`: `careStatus` (lastFedDays, lastWaterDays, neglected, healthPenaltyPerDay, reasons), `withdrawal` + cause, `minerals` flags, `wool` (`grade`, `daysSinceShear`, `clipTakenThisYear`), `lamenessScore`. `speciesChoreAlerts`: due (`hoof_check` 60 d, `parasite_check` 45 d) and `:missed` at 2× interval, with `enablingTool`. `predationRiskView` band/protection/recovery path. `herdHealthAlerts`. `PADDOCK_PARASITE_LOAD` at load ≥ 0.3 and `HERD_ATTRITION` on realized loss name an enabling tool. Sale-gate codes carry `enablingTool` via `livestockSaleEnablingTool`. |
| Recovery action | Each alert names the live tool that clears it (e.g.
  `perform_species_chore choreId=parasite_check`, `manage_livestock action=drench`,
  `manage_predation action=install controlId=electric_fence`,
  `manage_livestock action=clean_incident`, `manage_livestock action=treat`). |
| Buyer / disposal gate | `livestockSaleGate` reasons + `enablingTool` in the refusal payload. |
| Ledger / NAV | No read posting. |
| Exact symbols | `care.ts#careStatus`; `species-husbandry.ts#speciesChoreAlerts`; `predation.ts#predationRiskView`, `#predationRecoveryPath`; `livestock-sale-gate.ts#livestockSaleEnablingTool`; `observe-views.ts#herdDetailView`. |
| Evidence class | **source-verified**. |

## Disclosure check (cause, severity, ids, deadline, enabling tool)

| Condition | Earliest actionable observation | Names cause / severity / ids / deadline / tool? |
|---|---|---|
| Feed/water neglect | `get_herd_status.care.reasons` + `neglected` + `healthPenaltyPerDay`; `species:<id>:neglected` alert | Yes (reasons + enabling tool) |
| Due/missed `hoof_check`/`parasite_check` | `speciesChoreAlerts` due row (with cost & healthDelta) and `:missed` row at 2× interval | Yes (interval, cost, tool) |
| Parasite pressure | `PADDOCK_PARASITE_LOAD` at load ≥ 0.3 (FEC target, paddock id, `drench` tool) | Partly — no explicit deadline day on the notice; the alert carries `dueDay` |
| Copper risk | `assess_copper_risk` dry-run; `mineral:copper` high/severe observation | Yes |
| Low condition / lameness | `get_herd_status.lamenessScore` + `lamenessBand` | Yes (score / band) |
| Predation | `predationRiskView` band + avoided risk + recovery path; `predationAlerts` | Yes |
| Quarantine / withdrawal | `get_herd_status.withdrawal` (cause + days) + `get_food_safety_status` | Yes |
| Overdue shear | `wool.daysSinceShear` / `clipTakenThisYear` only | **No** — no due alert, no `enablingTool` naming `shear_wool`, no deadline (F-02) |

## Gate verdict

**Partially functional** — nearly every consequence is observable and
actionable, but the overdue-shear state has no alert or enabling-tool hint
(`F-02`), and `fleeceConditionGrade` cannot be seen deteriorating from a
muddy/contaminated fleece because that seam/parameter is never exercised by a
live caller (`F-10`).
