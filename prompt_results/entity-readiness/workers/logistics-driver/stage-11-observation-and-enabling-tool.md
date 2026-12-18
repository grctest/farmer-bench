# Stage 11 — Observation, status and the next enabling tool

**Gate:** `buildObservation`/`runTick` disclose logistics-driver role, skill, CDL/exemption, wage, fatigue, hours, fuel, load status, queue position and blocked hauls, and the tool surface offers the next enabling action (certify, reduce load, refuel, reassign, wait out queue); alerts name the exact gate that closed and no hidden state is required to recover.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Role/skill/fatigue/wage/hours published | crew readiness row: `role`, `skill`, `fatigue`, `morale`, `hourlyWageCents`, `hoursUsedToday`, `shiftHours` (`observe-views.ts:4691-4737`) | source-verified |
| CDL/exemption published | `certifications`, `certAttempts`, `nextAttemptDay`, `cdlExemptMiles` (`observe-views.ts:4699-4701,4738`) | source-verified |
| Fuel and load published | `activeLoad` with `bushels`, `weightLb`, `dest`, `usableFuelL`; `queuedHauls`, `blockedHauls` (`observe-views.ts:4630-4681`) | source-verified |
| Queue position published | `get_elevator_matrix` and `haul_load` data expose `queuedBu`, `queueWaitHours`, `acceptedBu`, `deferredBu`, `queueIdleCostCents` (`logistics.ts:880-924,1279-1288`) | source-verified |
| Next enabling tool | `enablingTool` on `FUEL_RESERVE_INSUFFICIENT` (`refuel`), gate codes, `SLOT_FULL`/`OUT_OF_HOURS`, `CRITICAL_TASK_REVIEW_FAILED` (`verify_task`), `PPE_REQUIRED` (`buy_ppe`) | source-verified |
| Alerts name exact gate | `blockedHauls` decode `pausedReason` to `AXLE_FROST_LIMIT`/`GVW_BREACH`/`PAYLOAD_EXCEEDED`/`REGULATORY_BLOCK` (`observe-views.ts:4666-4688`) | source-verified |
| Weight observation inherits 56 lb/bu | `activeLoad.weightLb` uses `DEFAULT_BUSHEL_WEIGHT_LB` (`observe-views.ts:4636-4638`) → **LOG-01** | source-verified |
| Specialty rejection enabling tool misleading | engine `SPECIALTY_REQUIRED` has no `enablingTool`; `haul_load` fallback says `activate_work_order` instead of `manage_workforce specialty` → **LOG-06** | source-verified |

## Complete trace

- **Public tool/action + schema:** `get_observation`, `get_hire_market`, `get_elevator_matrix`, `get_action_capacity`, `get_worker_performance`, `get_notices`.
- **Registration/availability:** observe domain entries are phase `'*'`; logistics/markets reads phase `'*'`.
- **Handler:** `buildObservation` assembles `readiness.crew`, `foremanAllowlist`, `taskKindMinSkill`, `reviewBacklog`; `crewReadiness` from `observe-views.ts`.
- **Engine mutation:** none (read-only projection).
- **Scheduler/Night caller:** provider loop rebuilds observation each round; `runTick` commits state then observation is read.
- **Persisted state & invariants:** observation reads state only; `settlementBasis.persistedIds` separates advisory from persisted numbers.
- **Observation/alert:** bounded notices/alerts/deadlines with `enablingTool`; `noticeEnablingTool` normalizes hints.
- **Ledger/NAV settlement:** NAV from `scoreFarmRun`/`computeNav` with basis labels; no settlement in observation.
- **Exact symbols:** `buildObservation`, `runTick`, `crewReadiness`, `activeLoad`, `blockedHauls`, `noticeEnablingTool`, `DEFAULT_BUSHEL_WEIGHT_LB`.
- **Evidence class:** source-verified.

## Assessment

**Pass with caveat.** Observation is comprehensive and actionable. LOG-01 propagates the wrong weight into the display; LOG-06 leaves one rejection with a misleading enabling tool.
