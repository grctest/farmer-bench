# Gate 7 — Recoverable at real cost

**Verdict: PASS (with F-07).** Every recovery action is a paid, once-per-phase tool path
booked to a ledger account; none erases the persisted history. `perform_species_chore
mortality_pickup` charges 1,200c and clears the chore alert but does **not** clear the
disposal clock or deadstock sale gate (F-07); `husbandry_task action=dispose` is the
path that does.

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action + schema | `perform_species_chore` (`check_brooder` 900c, `manage_litter` 1400c, `mortality_pickup` 1200c); `manage_livestock action=microclimate` (brooderTempC 3000c, airflow 4000c, creep 2000c, predatorProofed 5000c); `action=water` (`fill`/`test` 750c/`treat` 12c/head min 1200c/`thaw` 1800c/`repair` 25 000c); `action=treat`; `action=clean_incident` (450c/point); `action=pen_cleaning` (1200c); `action=depopulate`; `husbandry_task action=dispose` (render 5000c / compost 1500c with fresh bedding); `manage_predation action=dispose` (render 1800c, compost 400c, bury 600c); `manage_livestock action=sell` / `action=auction` (thinning) |
| Registration / availability predicate | `speciesDetail.kind === 'poultry'` for brooder/litter; `perform_species_chore` refuses a repeat in the same `yearIndex/day/phase`; `clean_incident` refuses when a `clean` care task is claimed this phase; `water` requires the opening `water_system` structure (`PREREQUISITE` otherwise) |
| Handler | `performSpeciesChore`, `microclimateLivestock`, `waterLivestock`, `cleanIncidentLivestock`, `remediatePenLivestock`, routine-husbandry, `chooseDisposalMethod`, `depopulateFollowup` |
| Engine mutation | litter +20 (cap 100), health +1/+2 (cap 100), `brooderTempC`, `ventilationAirflowHours`, `feedReserveKg`, `waterReserveL`, `incident.severityPoints`, `care.recentTasks`, `herd.incident` cleared at zero |
| Scheduler / Night caller | none — all are agent actions; `advanceDisposalCompounding` reads the `dispose` care stamp |
| Persisted state | `speciesDetail`, `care`, `incident`, `feedReserveKg`, `waterReserveL`, `treatments`, ledger |
| Observation / alert | recovery is observed via `healthPct`, `herdDetailView`, and the clearing of the due rows |
| Recovery action | Table below |
| Buyer / disposal gate | `lots` cannot be sold until `lotConsumptionBlock` clears; an incident write-down dries up with the incident |
| Ledger / NAV settlement | `postLedgerEntry` from `labor`/`utilities`/`repairs`/`veterinary` to `cash`, cash mirror refreshed from the ledger; `HERD-INCIDENT-CLEAN:<herd>:<kind>:<year>:<day>:<phase>` once-key on `clean_incident` |
| Exact source symbol | `SPECIES_CHORES`, `performSpeciesChore`, `brooderTargetTempC` (`species-husbandry.ts`); `herdIncidentCleanupCostCents`, `applyHerdIncidentTick` (`species-husbandry.ts`); `DISPOSAL_METHODS`, `chooseDisposalMethod` (`predation.ts`); `WATER_TREATMENT_CENTS_PER_HEAD`, `WATER_TREATMENT_MIN_CENTS`, `WATER_THAW_CENTS_PER_HOUR`, `WATER_REPAIR_CENTS` (`livestock-constants.ts`); `ROUTINE_PROCEDURES.pen_cleaning` (`routine-husbandry.ts`); `careTaskClaimedThisTick` (`care.ts`); `disposalClock` (`livestock-husbandry.ts`) |
| Evidence class | source-verified |

## Recovery comparison

| Lever | Cost | Effect | Residual |
|---|---|---|---|
| `manage_litter` | 1400c | +20 litter, +2 health, `recordCareTask('bedding')` | Litter still decays 2/night; missed-chore history retained |
| `check_brooder` | 900c | stamps target temp, +1 health | Temp expires 7 days after the stamp (`advanceSpeciesChoresNight`) |
| `microclimate` | 3000–5000c | sets brooder temp / airflow / (creep, predator-proof) | One-shot; a further change re-charges |
| `water fill` | no cash posting; capped at one day's need (`existing + qty ≤ dailyNeedL`); requires the opening `water_system` structure | restores `waterReserveL`, records the `water` care task | Outage refuses filling (`WATER_EMPTY`) until restored |
| `water thaw/repair/treat/test` | 1800 / 25 000 / 12c per head (min 1200) / 750c | restores intake | Once per call; repairs infrastructure asset |
| `treat` | treatment cost | clears disease over time | Withdrawal window blocks sale; 1.5× on overdose |
| `mortality_pickup` | 1200c | stamps `speciesDetail.lastChore*`, +0 health | Does **not** add a `dispose` care record, so the disposal clock and deadstock gate are unchanged (F-07) |
| `husbandry_task action=dispose` | 400–1800c (predation path) / 1500–5000c (husbandry path) | records `dispose` care, stops compounding, clears `DEADSTOCK_NOT_SALEABLE` | Method factor changes disease/predation pressure |
| `clean_incident` | 450c/point | removes incident severity, residual 25% | History array kept (bounded 8) |
| `depopulate` | 0 cash, 50% indemnity | removes whole batch | Requires an active reportable standstill |
| Thin via `sell`/`auction` | commission + spread | removes head, settles book value | Immature allowed on live sale at live weight |

- `brain dead` states cannot be reset by re-calling a chore: duplicate claims return
  `PRECONDITION_FAILED`.
