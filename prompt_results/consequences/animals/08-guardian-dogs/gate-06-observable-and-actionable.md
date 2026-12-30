# Gate 6 — Observable and actionable

**Verdict: Partially met** (source-verified; no runtime probe).

The primary loop is observable and actionable: `speciesChoreAlerts` names due/missed dog chores and yard defects with the enabling tool, `predationAlerts` names carcass deadlines and recent events, and `predationRiskView` publishes the measured protection plus a recovery path. Two readouts are wrong or missing: `get_herd_status` publishes an event-count band (M3), and no alert fires when an assigned dog's walk goes stale or its health drops below the 40% floor; `get_owner_status` omits the guardian handling readout (H1). Dead dog herds still get yard/assignment alerts and missed-chore notices have no enabling tool (L3).

## Complete trace tuple

| Field | Current source |
|---|---|
| Public tool / action / schema | `get_observation`; `get_herd_status`; `manage_predation action=risk|status`; `perform_species_chore`; `get_species_status`; `get_owner_status`; `get_wellbeing_status`; `manage_predation action=status`. |
| Registration / availability predicate | Observe tools are phase `*`; `manage_predation` status/risk phase `M/A/E`; `get_species_status` phase `*`. |
| Handler | `buildObservationTail` (fans in `speciesChoreAlerts` and `predationAlerts`); `predationRiskView`; `speciesChoreAlerts`; `predationAlerts`; `herdStatus`; `ownerStatusPayload`. |
| Engine mutation | None (read-only); alerts and risk views are pure projections of persisted state. |
| Scheduler / Night caller | `buildObservationTail` is called by `buildObservation` on every read; alerts also survive as `state.notices` written at Night. |
| Persisted state | Derived from gate 5 fields; notices may be persisted (`PREDATION_EVENT`, `DEAD_STOCK_OVERDUE`, `SPECIES_CHORE_MISSED`, `HERD_FIRE_INCIDENT`, `GUARDIAN_LIABILITY`). |
| Observation / alert | `speciesChoreAlerts`: `yard_siting` (missing secured/sheltered/water/assignment; `enablingTool` = `perform_species_chore choreId=repair_yard` or `manage_predation action=assign_guardian`), due + missed chore rows with cost/health delta. `predationAlerts`: bedding `<60`, pests `>=5`, hygiene overdue, `undisposed carcass` with `deadlineHoursRemaining` and `enablingTool: manage_predation`, last 3 kills/injuries. `predationRiskView`: `nightlyRiskPct`, `riskBand`, `guardianWalkEfficacyPct`, `protection` (controls/guardian/combined/avoided), `recovery` steps + `freeRestock:false`. `get_observation` per-herd: engine `predationRiskBand`, `predationProtectionPct`, `predationRecoverySteps`, `daysToPeak`, `historicalEvents`. |
| Recovery action | Enabling tools on each alert/step are registered and callable (chore ids, `manage_predation` actions, `buy_livestock`, `manage_livestock action=treat`). |
| Buyer / disposal gate | `livestockSaleEnablingTool('WORKING_ANIMAL_NOT_SALEABLE')` returns `manage_predation action:assign_guardian`; `DEADSTOCK_NOT_SALEABLE` returns `husbandry_task action:dispose` (registered) and `manage_predation action=dispose` is the predation-domain disposal path. |
| Ledger / NAV settlement | Read-only. |
| Exact source symbol | `speciesChoreAlerts` (`species-husbandry.ts:669`), `predationAlerts` (`predation.ts:1091`), `predationRiskView` (`predation.ts:664`), `predationRiskBand` (`predation.ts:457`), `herdStatus` (`foundation.ts:723`), `ownerStatusPayload` (`wellbeing-system.ts:381`), `buildObservationTail` (`observe-views.ts:7459, 7617, 7629`). |
| Evidence class | source-verified |

## Earliest actionable observation (source)

| Failure | Earliest observation | Resolves? |
|---|---|---|
| Feed/water/vet neglect | `get_herd_status.care` (`neglected`, `lastFedDays`, `lastWaterDays`, `lastVetDays`, reasons); `get_observation` alert `species:<id>:neglected` | Yes — `manage_livestock action=feed/water/treat` |
| Walk due/stale | `speciesChoreAlerts` due at 7 days (`perform_species_chore choreId=walk_guardian_dogs`), missed at 14 days | Yes (but no alert at the 30-day efficacy-zero point; requires reading `manage_predation action=risk`) |
| Bad yard | `speciesChoreAlerts` `yard_siting` (+ `herdWelfare.issues` contains `inadequate guard yard`) | Partly — for a range-purchased dog `repair_yard` returns `PRECONDITION_FAILED` until a housing is assigned (L4) |
| Low dog health | `get_herd_status` healthPct; chore severity escalates; no dedicated alert for <40% assigned-dog threshold | Partly — `manage_livestock action=treat`; no alert that the assigned dog's protection is zero |
| Stale assignment | No alert; only `manage_predation action=risk` / `get_observation.predationProtectionPct` show the drop | Readable, not pushed |
| Predation risk | `get_observation` engine band + `predationRiskView.riskBand`; `get_herd_status` band is wrong (M3) | Yes via `manage_predation action=risk` |
| Carcasses | `predationAlerts` dead-stock row with `deadlineHoursRemaining` and `enablingTool`; Night `DEAD_STOCK_OVERDUE` notice | Yes — `manage_predation action=dispose` |
| Fire/spill on dog | `HERD_FIRE_INCIDENT` / `HERD_SPILL_INCIDENT` notice (enabling `manage_livestock action=clean_incident`); health/condition/feed debits | Yes — but yard remains unchanged (M7) |
| Bite / handling | No public trigger; `get_owner_status` omits `guardianDisposition`/`guardianBiteProbability` | **No (H1)** |
| Dead dog alerts | `speciesChoreAlerts` still emits `yard_siting` and due chores when `head === 0` | Noise (L3) |

## Gaps

- **M3** — `herdStatus` computes `predationRiskBand` from `herd.predation.events.length` (≥3 high, ≥1 medium, else low), while `predationRiskBand`/`predationRiskView` derive it from `nightlyRiskPct`. A stale-walk herd with zero events reads `low` in `get_herd_status` and `medium`/`high` in `manage_predation action=risk`.
- **H1** — `get_owner_status` / `get_wellbeing_status` call `ownerStatusPayload({ wellbeing })` with no `guardianDogs`/`handlingContacts`, so the published guardian fields are never populated.
- **L2** — `get_species_status` returns only `speciesDetail`; no `yardSiting`, walk age, `workingAnimal` or assigned-herd ids. `manage_predation action=status` omits `guardianHerdIds` and walk stamps.
- **L3** — working-dog yard/assignment alerts are not gated on `head > 0`; `SPECIES_CHORE_MISSED` and `PREDATION_EVENT` notices carry no `enablingTool`.
- **Observation of lost deterrence** is passive (only via `manage_predation action=risk` or `get_observation.predationProtectionPct`), not an alert before a kill.
