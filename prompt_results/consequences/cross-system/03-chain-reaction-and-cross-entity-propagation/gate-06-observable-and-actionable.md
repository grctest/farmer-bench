# Gate 6 — Observable and actionable

Observation must name origin, severity, affected ids, deadline and enabling tool before the
loss is irreversible.

## Evidence class

`source-verified`. No dispatcher probe was run.

## Trace tuple

| Component | Source |
|---|---|
| Public tools | `get_observation` (read), `get_herd_status`, `get_action_capacity`, `get_food_safety_status`, `get_weather_forecast`, `get_soil_report`, `get_livestock_movements` |
| Registration/availability | `get_observation` at order 0, phase `'*'`; `get_herd_status` in foundation; `get_food_safety_status` in w3 read tools |
| Handler | `src/farmbench/tools/registry/observe.ts#observeToolEntries`; `registry/w3-read-tools.ts#w3ReadToolEntries` |
| Engine mutation | None: observation is a read-only projection (`buildObservation`) |
| Scheduler/Night caller | `buildObservation` called from the session/provider loop (`src/farmbench/engine/observe.ts`), not a tick |
| Persisted state | Reads the same `FarmState` fields listed in Gate 2 |
| Observation/alert | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `#fieldDecisionProjection`, `#environmentalReadinessAlerts`, `#noticeEnablingTool`, `#resolveEnablingTool`; `observe.ts#buildObservation`; `enabling-tool-integrity.ts#validateRegisteredToolReference` |
| Recovery action | Every alert carries a registered `enablingTool`; hint resolution maps legacy names |
| Buyer/disposal gate | `get_food_safety_status` projects herd withdrawals, lot holds, honey withdrawal, residue fine |
| Ledger/NAV settlement | `buildObservation` `nAV` + `settlementBasis.persistedIds` |
| Exact symbols / evidence | per-chain table below — `source-verified` |

## Earliest disclosure per chain

| Chain | Observation / notice | Severity | Ids / deadline | Enabling tool | Discloses before terminal? |
|---|---|---|---|---|---|
| Herd disease | `HERD_INFECTION` notice (`livestock-tick.ts:1185`); `HERD_ATTRITION`; `herd:${id}:attrition_risk` alert (`observe-alerts.ts:2209`); HPAI `hpai:${id}:report` | High (attrition/HPAI); notice severity mapped by `noticeSeverity` | `herdId`; `daysRemaining` in `outbreak`; HPAI shows `REPORTABLE_STANDSTILL_DAYS` | notice code mapping: `HERD_ATTRITION` → `manage_livestock`; source alert → `get_herd_status`; HPAI → `manage_livestock action:report_disease` | Yes for disease/attrition; `HERD_INFECTION`/`HERD_PREVALENCE` themselves have no mapped enabling tool (see gaps) |
| Bought-in quarantine | `biosecurity:standstill:${herd.id}` alert (`observe-alerts.ts`) | High | `herdId`, `daysRemaining` | `get_livestock_movements` | Yes, before sale |
| Material-vector exposure | `MATERIAL_VECTOR_EXPOSURE` notice; `materialVectorEpisodeIds`; `herdDecisionProjection` standstill/outbreak | Mapped by `noticeSeverity` | herd id and `materialLotId` in message | none on the notice; sale refusal names `manage_livestock action:standstill_status` | Yes, but enabling tool is only on refusal |
| Wet grain | `WET_HOLDING_LIMIT` notice (`market-system.ts`), `SILO_HEATING`; `grainStorageRiskReadout` (pre-sale risk) | `noticeSeverity` | lot id, `limitHours`, next-day spoilage % | `manage_storage` (both notices) | Yes — the limit is crossed before the next Night shrink |
| Machine breakdown | `paused_operator` order alert names `repair_machine` and `activate_work_order`; `DUE_SERVICE`; machine breakdown notice | High | machine id, order id, `readyTick` | `repair_machine`, `activate_work_order`, `schedule_maintenance` | Yes — pause occurs before the next window |
| Water right lapse / burst | `WINTERISATION` pre-deadline alert (14-day horizon), `PIPE_BURST_ACTIVE` / `WATER_RIGHT_EXPIRED` decision responses and observation | Medium→High; `winter.overdue` flips to High | field id, `dueDay`/`burstUntilDay`, repair cost | `winterise_irrigation`, `repair_burst_pipe`, `buy_water_right` | Yes — pre-deadline alert includes exact cost |
| Drift | `SPRAY_DRIFT_COMPLAINT` notice; `get_community`/`get_reputation('neighbour:<id>')` standing and complaints | Medium/High (per `noticeSeverity`) | neighbour id, magnitude, standing | `respond_to_complaint` | Yes — complaint is persisted as soon as the spray completes |
| Worker injury/illness | `WORKER_INJURY` → `hire_worker`; `WORKER_ILLNESS` → `rest_worker`; `get_worker_exposure` / `get_observation` readiness | mapped | worker id, `daysRemaining` | `hire_worker`, `rest_worker` | Yes |
| Owner overload | `get_owner_status` (`ownerStatusPayload`) and `get_action_capacity`; `CAPACITY_SLIP_RISK_CAP` readout | medium | `sleepDebt`, `fatigue`, `slipRisk` | `rest_until_fit`/`rest_worker`-style rest action (observation) | Yes, via read tools |
| Finance | `Observation.cashFlow`/payable wall; `get_upcoming_obligations`; `forcedWindowDeadline`; bankruptcy alerts | high when payables exceed cash | obligation ids, due days | `borrow_operating_line`, `sell_product`, etc. | Yes |

## Actionability checks

- `noticeEnablingTool` resolves legacy names (`enabling-tool-aliases.ts`) and validates
  against the live registry via `validateRegisteredToolReference`; a phantom tool is never
  published.
- `herdDecisionProjection` tags advisory vs persisted ids; `outbreak` carries
  `basis: 'persisted-state'`, `enablingTool: 'manage_livestock'`; `standstill` carries
  arrival and `quarantined`.
- `fieldDecisionProjection` and `environmentalReadinessAlerts` set `settlementInput: false`
  on advisory numbers.

## Gaps

- `HERD_INFECTION`, `HERD_PREVALENCE` and `MATERIAL_VECTOR_EXPOSURE` codes are absent from
  the notice→tool map in `observe-alerts.ts`, so those notices carry no validated
  `enablingTool`. The separate herd alerts cover the disease path, but the material-vector
  notice is only actionable after a sale refusal.
- `herdDecisionProjection.saleGate` comes from `saleGateForHerd(...)`, not the authoritative
  `livestockSaleGate`; it does not include `quarantineUntilDay`, arrival standstill,
  clinical-sick, certificate or control-zone checks. The agent can therefore read
  `saleGate.allowed: true` while a real sale would fail `QUARANTINE_BLOCK`/`STANDSTILL_BLOCK`.
- Post-sale drift fine is not disclosed because no monetary fine is posted at a plain drift
  complaint.

## Tool schema notes

- Read tools (`get_observation`, `get_herd_status`, `get_action_capacity`,
  `get_food_safety_status`, `get_weather_forecast`, `get_soil_report`) are closed-schema,
  phase `'*'` reads; they never mutate state.
- Every alert/notice carries a `tool`/`enablingTool` string validated by
  `validateRegisteredToolReference`; `inputSchema` for each is published through
  `exportToolSchemas`.

## Verdict

**Partially functional** — every chain has an early alert with ids and (mostly) a readable
when-to-act tool and deadline; the three herding notice codes and the observed `saleGate`
projection are inconsistent with the authoritative gate.
