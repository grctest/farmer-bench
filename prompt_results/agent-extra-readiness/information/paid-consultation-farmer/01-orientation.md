# Stage 1 — Orientation

**Question:** do `buildObservation` and the info reads surface specialists, fees, confidence
scopes and the enabling request tool before the agent acts?

## Contract

`lat.md/information-programs.md#Professional consultations` says
`consultation.ts#consultationAlerts` feeds `observe.ts#buildObservation`, and
`consultation.ts#SPECIALISTS` publishes fees, lags, accuracy and bias for six specialists.
`lat.md/tools.md#Observations` says the compact observation view exposes farm truth and an
`info` slice for information markets.

## Live call chain (source-verified)

- `src/farmbench/engine/observe-views.ts:252` imports `consultationAlerts`, and
  `observe-views.ts:7624` spreads it into the alert fan-in built by `buildObservationTail`.
  → `buildObservation` only receives consultation **alerts**, which exist only after a
  request has been placed.
- `src/farmbench/engine/observe.ts` does **not** import or project any consultation roster,
  fee, lag, topic scope, budget or `manage_consultation` hint. The `info` slice
  (`Observation.info`) covers advice sources, subscriptions, sensors and advice reads only
  (`observe.ts:4117-4184`).
- Specialist metadata is reachable through `manage_consultation action=status`
  (`src/farmbench/tools/registry/consultation.ts:215-280`), which returns
  `specialists[].{id,label,costCents,lagDays,accuracy,bias,conflict,topics}`, budget
  counters and `requests[]`.
- `SPECIALIST_TOPICS` (`src/farmbench/engine/consultation.ts`) is the confidence-scope table:
  vet→health, agronomist→crop, nutritionist→nutrition, accountant→finance,
  lawyer→contract, union_rep→labour.

## Fixed-seed probe (`--seed 1`, morning day 1)

`createRun({seed:'1'})` → `buildObservation(state, {}, undefined)`:

- Top-level keys: `yearIndex,day,phase,tick,date,cashCents,opportunities,sales,welfareCertification,domains,capabilities,systems,capacity,allowExternalLabor,crewHired,crewHint,fieldCount,workOrderCount,noticeCount,notices,storage,workOrderIds,cashFlow,pendingInputs,finance,fields,herds,poultryNextActions,speciesChoreView,perennialPayback,reputation,regulatorStanding,marketReport,diversified,v6,catalogues,wildlife,weather,climate,infrastructure,externalities,contractor,readiness,foremanAllowlist,foremanBlockedOperations,taskKindMinSkill,owner,tax,labourComplianceView,labourReserveView,workOrders,alerts,deadlines,settlementBasis,advisoryProjection,activity`.
- No `info` slice (no subscriptions yet).
- Serialized observation contains `specialist`: false, `manage_consultation`: false.
- After one request, `buildObservation` gains exactly one alert:
  `consult:CONSULT-0-1-0` with `replyState: "pending"`, `enablingTool:
  "manage_livestock action=call_vet"`, message
  `Consult requested from vet; reply day 3, brief quality 0.885`.
- After replies resolve, `--seed 1` produced 7 `consult:*:advice` alerts with `replyState:
  "ready"` and a per-reply `enablingTool`; the lawyer and union-rep `change_plan` replies
  pointed at `record_crop_plan` (see stage 6 and finding F2).

## Verdict

**Partial — discoverable on demand, not surfaced by observation.** An agent that inspects
the tool list finds `manage_consultation` (description names fees, lags, accuracies and
topics) and can call `action=status` for the full roster. But an agent relying on
`buildObservation`/the `info` slice gets **nothing** about consultations until after it has
already booked one: no specialist list, no fees, no scope map, no budget counter, and no
`manage_consultation` enabling hint. Orientation therefore relies on the agent choosing to
call an undocumented status action.

### Fix

Add a compact `consultations` block to `buildObservationTail` (or extend `Observation.info`)
with `specialists: [{id,label,costCents,lagDays,topics}]`, `requestsUsed`,
`requestsMax`, `perSpecialistUsed`, `maxPerSpecialist` and `enablingTool:
'manage_consultation'`. That makes the roster/scopes visible before the first booking
without paying the full status payload on every observation.
