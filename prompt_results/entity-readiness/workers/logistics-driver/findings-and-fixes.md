# Findings and fixes

Re-derived on 2026-12-30 from the current tree for
`prompts/plan-prompt/workers-06-logistics-driver.md`.
Method: static source verification only; evidence class `source-verified` except
where marked. Runtime behaviour was not re-probed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money
mint), **High** (advertised capability dead, materially misleading, economically
exploitable or major compliance gap), **Medium** (partial mechanic, hidden state,
material agent friction), **Low** (localised schema/document/helper drift).

No Critical finding was identified in this pass. No money-mint or state-corruption
path was found in the haul or payroll chain.

---

## LOG-01 — Haul weight gates weigh every crop at 56 lb/bu  · **High**

**Evidence:** source-verified.

`src/farmbench/engine/freight.ts#DEFAULT_BUSHEL_WEIGHT_LB` is a single constant
(56). Every road-weight consumer uses it regardless of crop:

- `src/farmbench/engine/crop-haul.ts#haulLoadGate` — `payloadBu =
  floor(payloadTons * 2000 / 56)` and `loadLb = bushels * 56`.
- `src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict` — `grossLb =
  ceil(bushels * 56)`.
- `src/farmbench/tools/registry-work-order-activation.ts` (frost-axle block) —
  `loadBu * DEFAULT_BUSHEL_WEIGHT_LB`.
- `src/farmbench/engine/observe-views.ts` — `activeLoad.weightLb = bushels * 56`.
- `src/farmbench/engine/freight.ts#truckLoadsForBushels` — freight load count
  uses the 56 lb/bu capacity.

`src/farmbench/core/units.ts#BUSHEL_WEIGHT_POUNDS` already publishes the
per-crop test weights (`soybeans: 60`, `wheat: 60`, `barley: 48`, `canola: 50`,
`oats: 32`) and is not consulted.

**Consequence (arithmetic).** At 60 lb/bu, the accepted 892 bu load is
53,520 lb = **26.76 short tons**, over the published 25-short-ton payload, and
17,840 lb/axle — over the 15,000 lb spring-frost axle limit. So an agent that
loads soybeans or wheat to the gate's cap silently breaks both limits; the gate
also under-counts truckloads and freight for heavier crops.

**Fix.** Pass the lot's crop test weight into `haulLoadGate`,
`haulComplianceVerdict`, the activation axle block, the observation weight and
`truckLoadsForBushels`: resolve `BUSHEL_WEIGHT_POUNDS[lot.productId]` (falling
back to `DEFAULT_BUSHEL_WEIGHT_LB`) and thread it as a parameter (never a caller
value). Keep `DEFAULT_BUSHEL_WEIGHT_LB` only as the fallback.

**Positive regression scenario:** a 60 lb/bu soybean lot at 892 bu is rejected by
`haulLoadGate`/`haulComplianceVerdict` with `PAYLOAD_EXCEEDED` (and
`AXLE_FROST_LIMIT` in Feb–Apr), while the same 892 bu of corn passes.
**Negative regression scenario:** a 56 lb/bu corn load at the payload cap still
settles as `OK`; a caller-supplied `weightLb` is ignored and echoed.

---

## LOG-02 — CDL requirement can never fire; the `cdl` exam is dead  · **High**

**Evidence:** source-verified.

`cdlGateForHaul` requires a CDL only when
`!haulWithinCdlExemption(distanceKm, exemptMiles)`
(`src/farmbench/engine/task-assignments.ts#haulWithinCdlExemption`,
`FARM_CDL_EXEMPT_MILES = 150`). Every destination that can reach the gate is
12–42 km:

- `src/farmbench/tools/registry/logistics.ts#HAUL_DISTANCE_KM` and
  `haulDistanceKm` — elevator 18 km, coop 28 km (neighbour override), processor
  42 km, feed_mill 24 km, food_hub 35 km, direct_csa 12 km.
- `src/farmbench/engine/task-assignments.ts#haulDistanceKmForDest` — the same
  table used by `operatorQualifiedForOperation` and `regulatoryHaulDistanceKm`.

42 km = 26.1 statute miles, so `cdlRequired` is always false. The only way to
exercise the gate is an engine/test seam (`workerSeams[].cdlExemptMiles`,
bounded ≤ 149 by `src/farmbench/engine/state/invariants-foundation.ts`), which
still cannot be reached with a ≤ 26-mile destination.

**Consequence.** The prompt's "out-of-exemption haul beyond 150 miles without a
CDL" worst case is unreachable; `attemptCertification(..., 'cdl')` costs 6,000 c
and changes nothing in any agent-authored state.

**Fix.** Either add at least one real destination beyond the exemption radius
(e.g. a distant processor/rail terminal in the buyer catalog whose
`haulDistanceKm` exceeds 150 mi, surfaced as an explicit buyer choice), or
document the gate as a statutory guard that only the seam can tighten. The
former is preferred: the gate, `REGULATORY_BLOCK` rejection, and the CDL exam
should all be reachable and economically meaningful.

**Positive regression scenario:** hauling to a >150-mile buyer without a `cdl`
returns `REGULATORY_BLOCK`; after a passed `cdl` exam the same order activates.
**Negative regression scenario:** a ≤150-mile buyer needs no CDL; a hire-time
`cdlExemptMiles` declaration is still ignored.

---

## LOG-03 — Compliance rejections name unregistered enabling tools  · **High**

**Evidence:** source-verified.

`src/farmbench/engine/scheduler/index.ts#haulComplianceVerdict` returns
`enablingTool: 'reduce_bushels' | 'reschedule'`, and the frost-axle branch of
`src/farmbench/tools/registry-work-order-activation.ts` points at the same
values. Neither `reduce_bushels` nor `reschedule` is a registered tool name
(`src/farmbench/tools/registry*.ts`); neither is an alias in
`src/farmbench/engine/enabling-tool-aliases.ts`. The observation layer
(`src/farmbench/engine/observe-views.ts`, `blockedHauls` mapping) additionally
hardcodes `enablingTool: 'activate_work_order'`, which cannot reduce a bushel
count or reschedule a frost-window haul.

**Consequence.** A rejected `AXLE_FROST_LIMIT` / `PAYLOAD_EXCEEDED` /
`GVW_BREACH` tells the agent to call a tool that does not exist. Recovery is
only discoverable by guessing `cancel_work_order` + `haul_load` with fewer
bushels. This is exactly the "next enabling tool" the prompt requires.

**Fix.** Point these paths at registered tools: `cancel_work_order` (and/or
`haul_load` for a smaller load), and `schedule_delivery` + `haul_load` for a
later window. Add a registry-validation test that every `enablingTool` literal
returned by the scheduler/activation/observation resolves via `findTool`.

**Positive regression scenario:** an `AXLE_FROST_LIMIT` rejection returns an
`enablingTool` that resolves through `findTool`, and following it yields a legal
haul.
**Negative regression scenario:** an unknown enabling tool literal is refused by
the registry-coverage test.

---

## LOG-04 — GVW gate compares payload-only weight to 80,000 lb  · **Medium**

**Evidence:** source-verified.

`haulComplianceVerdict` and `haulLoadGate` compute `grossLb = bushels * 56` and
compare it to `CALIBRATED_MACHINERY.grossVehicleWeightLb = 80,000`. No truck or
trailer tare weight is added. With the 25-short-ton payload cap (50,000 lb) the
GVW check can only bind when the catalog's `payload_tons` exceeds 40 tons
(commit-artifact test `workers-logistics-driver.test.ts` "rejects GVW above the
calibrated limit with a high-payload rig" does exactly that), so the published
80,000 lb GVW is never the binding constraint on the real 25-ton truck.

**Fix.** Include the truck/trailer tare in the gross vehicle weight (or rename
the check to a payload-only limit), and publish the tare from the catalog so the
80,000 lb law is the actual authority.

**Positive regression scenario:** a 25-ton load on a truck with a 30,000 lb tare
reports `grossLb = 80,000` and a load above the cap returns `GVW_BREACH`.
**Negative regression scenario:** a legal 25-ton load settles `OK` without
triggering the GVW gate.

---

## LOG-05 — Published `HAUL_MIN_SKILL = 0.5` is shadowed by the 0.6 specialty floor · **Medium**

**Evidence:** source-verified.

`src/farmbench/engine/scheduler/index.ts#HAUL_MIN_SKILL = 0.5` is checked in
`operatorQualifiedForOperation` for `haul`. But `SPECIALTY_FOR_OPERATION.haul =
'machine_operator'` (line ~257) is checked first, and the corresponding
`WORKER_SPECIALTIES.machine_operator.minSkill = 0.6`
(`src/farmbench/engine/workforce.ts`). `setWorkerSpecialty` also refuses a
specialty below its own floor. Therefore a driver at skill 0.5 can never pass the
haul gate; the effective threshold is 0.6.

**Fix.** Decide the policy and state it once: either lower
`WORKER_SPECIALTIES.machine_operator.minSkill` to 0.5, or raise
`HAUL_MIN_SKILL` to 0.6 and stop publishing the 0.5 haul rule.

**Positive regression scenario:** a 0.6 logistics driver with the specialty can
bind a haul.
**Negative regression scenario:** a 0.5 driver is rejected with the documented
code (`SPECIALTY_REQUIRED` / `INSUFFICIENT_SKILL`) that matches the published
threshold.

---

## LOG-06 — `workerSkillFactor` is never consumed by the haul path  · **Medium**

**Evidence:** source-verified.

`src/farmbench/engine/workforce.ts#workerSkillFactor` is called only from
`crop-completion-harvest.ts` (harvest settlement) and the milking path
(`registry-livestock.ts`). Neither `crop-haul.ts#applyHaulWorkOrder` nor the
`haul_load` handler reads it. A logistics driver's skill above the 0.5/0.6 gate
has no economic effect on the haul.

**Fix.** Apply `workerSkillFactor(state, order.operatorId)` to the haul's
realised value/grade (mirroring harvest), or document that hauling is a binary
qualification and drop the skill coupling from the driver spec.

**Positive regression scenario:** a 1.2-skill driver settles a slightly better
load value than a 0.6 driver on the same seed.
**Negative regression scenario:** a null/owner operator still returns factor 1
and an unchanged settlement.

---

## LOG-07 — Missed delivery windows never affect driver performance  · **Medium**

**Evidence:** source-verified.

`src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` lowers buyer
standing and posts the missed-window penalty. It writes no
`workerSeams[].performanceScore`, no `incidentCount`, and no haul review notice
on the bound driver. `worker-performance.ts#advanceWorkerPerformanceNight` only
folds chore tickets (`taskAssignments`) and manager `haulReview` records.

**Fix.** When a delivery booking is missed, attribute it to the last worker who
held the haul order (if any) and fold the miss into that worker's
performance/incident counters, or explicitly document that missed windows are a
buyer-standing-only cost.

**Positive regression scenario:** missing a booking tied to a driver's haul
lowers that driver's `performanceScore` once and increments `incidentCount`.
**Negative regression scenario:** a missed booking with no bound worker leaves
worker seams unchanged.

---

## LOG-08 — Observation blocked-haul hints and queue state are incomplete  · **Medium**

**Evidence:** source-verified.

`src/farmbench/engine/observe-views.ts` (crew view, around lines 7112–7169):

- `blockedHauls` matches only `paused_*` orders and hardcodes
  `enablingTool: 'activate_work_order'` for every class, even when the pause is
  `operator_no_show` (needs `delegate_work_order`) or a compliance breach (needs
  `cancel_work_order` / a smaller `haul_load`).
- `activeLoad` reports `orderId`, `bushels`, `weightLb` (56 lb/bu), `dest` and
  `usableFuelL`, but no `queueWaitHours`/`queueIdleCostCents` for the load. Queue
  wait is only visible through the separate elevator slice.

**Fix.** Map each pause reason to its real enabling tool (consistent with
LOG-03), and add the active load's `queueWaitHours` (via
`unifiedReceivingQueue`) so the agent can see the queue cost before committing.

**Positive regression scenario:** an operator no-show haul reports
`enablingTool: 'delegate_work_order'`; an active load reports a finite
`queueWaitHours`.
**Negative regression scenario:** an owner-only farm still emits no crew entries.

---

## LOG-09 — `verifyTask` haul review covers `haul` but not `transport_machine`  · **Low**

**Evidence:** source-verified.

`src/farmbench/engine/delegation.ts#verifyTask` looks up a work order by
`candidate.operation === 'haul'` only. A `transport_machine` order (also gated
by `cdlGateForHaul` and the haul compliance verdict) cannot be reviewed via the
haul branch and returns `UNKNOWN_TASK`.

**Fix.** Match `isHaulOperation(order.operation)` instead of `'haul'`.

**Positive regression scenario:** a manager can record a `haulReview` on a
`transport_machine` order.
**Negative regression scenario:** an unknown id still returns `UNKNOWN_TASK`.

---

## LOG-10 — Handler aliases absent from the exported input schema  · **Low**

**Evidence:** source-verified.

`haul_load` reads `dest`/`destination` and
`operatorId`/`operator`/`operator_id`, but the exported fallback schema
(`src/farmbench/tools/input-schema-fallbacks.json`, `tools.haul_load`) lists
`dest`, `operator_id`, `worker_id` and not `destination` / `operator`. Under
`additionalProperties: false` those aliases can be rejected before the handler
sees them.

**Fix.** Add the aliases to the fallback vocabulary, or remove them from the
handler's accepted keys so schema and handler agree.

**Positive regression scenario:** the exported schema admits every alias the
handler reads for `haul_load`.
**Negative regression scenario:** an unknown property is still rejected.

---

## LOG-11 — `runNightDomainPasses` is module-private  · **Low**

**Evidence:** source-verified.

`src/farmbench/engine/labor-system.ts#runNightDomainPasses` exists with live
callers (both the hired-crew and owner-only branches of
`createLaborSystem`), but is not exported. The prompt lists it as an anchor.

**Fix.** Export it (documenting it as the shared Night-pass entry point) or
correct the prompt's anchor list.

**Positive regression scenario:** the exported helper runs the same domain
passes as the Night path.
**Negative regression scenario:** no duplicate Night-pass caller is introduced.

---

## LOG-12 — `WorkerState.housing` morale modifier contradicts the "no housing" premise  · **Low**

**Evidence:** source-verified.

`src/farmbench/engine/labor.ts` carries `housing?: 'provided' | 'none'` and
`src/farmbench/engine/labor-system.ts` applies `-10` morale when
`housing === 'none'`. The `set_worker_schedule` tool can set it. The prompt
states workers are strictly working capacity with no housing simulation. No
per-diem cost exists anywhere in `src/` or `lat.md/` — that part is confirmed.

**Fix.** Remove the housing morale term (or document it as an advisory-only
modifier). Do not add per-diem.

**Positive regression scenario:** hiring a `logistics` driver and running a
Night leaves `morale` unaffected by housing.
**Negative regression scenario:** no hidden per-diem debit appears in the
ledger.

---

## Resolved items not re-reported

Per the prompt's "Current implementation notes", the following were
source-verified as live and are **not** reported as open: per-role wage bands
(`ROLE_WAGE_BAND` maps `logistics` → `logistics` band 1700–3000), the overtime
multiplier, `orderHours = 0` at Night, `MAX_SPEND_AUTHORITY_CENTS`,
`regulatorStandingView`, `TRUCK_PAYLOAD_SHORT_TONS = 25`, the frost-axle/GVW
gates existing in the scheduler haul path, and certification gates.

## Evidence/execution note

- No `bun test`, check chain, or live provider was run.
- Positive/negative regression scenarios above are proposed for the existing
  `tests/unit/entity-readiness/workers-logistics-driver.test.ts` suite.
- If an operator authorizes a fixed-seed dispatcher probe, record seed, ruleset,
  opening scenario and horizon before citing it.

---

## Implementation status (2026-01-02)

All twelve findings were re-checked against the current tree and implemented (or, where
the report offered a documentation alternative, fixed in code). Verification commands
and results are recorded in [verification.md](verification.md).

| Id | Status | Files / symbols changed | Regression evidence |
|---|---|---|---|
| LOG-01 | Implemented and verified | `engine/crop-haul.ts#haulBushelWeightLbForCrop`, `haulLoadGate`; `engine/scheduler/index.ts#haulComplianceVerdict`; `tools/registry/logistics.ts` (`rankHaulDestinations`, `haul_load` load count); `engine/observe-views.ts` (`activeLoad.weightLb`); `engine/machinery-system.ts#roadHaulBurnL`; `tools/registry/storage.ts` overflow plan | `LOG-IMPL-01` tests (soybean 892 bu refused, corn passes; verdict weighs lot crop) |
| LOG-02 | Implemented and verified | `catalog/data/markets/markets.json` (`export_terminal` channel), `catalog/data/grain-handling/receiving.json` (band); `engine/task-assignments.ts`, `engine/crop-haul.ts`, `tools/registry/logistics.ts` distance tables; `tools/registry-work-order-activation.ts` (CDL gate moved ahead of generic qualification so the specific code surfaces) | `LOG-IMPL-02` (schedule + `haul_load` to export terminal returns `REGULATORY_BLOCK`, passes with earned `cdl`) |
| LOG-03 | Implemented and verified | `engine/scheduler/index.ts#haulComplianceVerdict` enabling tools → `haul_load`/`resume_work_order`; `engine/observe-views.ts` blocked-haul hints mapped per pause reason | `LOG-IMPL-03` (every named enabling tool resolves via `findTool`) |
| LOG-04 | Implemented and verified | `catalog/equipment.ts` (`tare_lb`), `catalog/data/equipment.json` (30,000 lb on both grain trucks); `engine/crop-haul.ts#haulLoadGate`, `engine/scheduler/index.ts#haulComplianceVerdict`, `engine/scheduler/machine-capability.ts` | `LOG-IMPL-04` (legal 25-ton corn load reports `grossLb = load + tare`; high-payload rig breaches GVW) |
| LOG-05 | Implemented and verified | `engine/scheduler/index.ts#HAUL_MIN_SKILL` set to 0.6, matching `WORKER_SPECIALTIES.machine_operator.minSkill` | `LOG-IMPL-05` (0.5 driver refused, 0.6 driver binds) |
| LOG-06 | Implemented and verified | `engine/crop-haul.ts#applyHaulWorkOrder` applies `workerSkillFactor(state, order.operatorId, order.operation)` to the received-lot value | `LOG-IMPL-06` (higher-skill driver realises higher received-lot value) |
| LOG-07 | Implemented and verified | `engine/market-system.ts#applyDeliveryWindowMisses` → `attributeMissedWindowsToDrivers` (EWMA score drop + incident on the bound driver) | `LOG-IMPL-07` (miss lowers score and increments incident; orphan booking leaves seams unchanged) |
| LOG-08 | Implemented and verified | `engine/observe-views.ts` crew view: pause-reason → real enabling tool mapping, `activeLoad.queueWaitHours` / `queueIdleCostCents`; `engine/observe.ts#CrewReadinessObservation` type | `LOG-IMPL-08` (`operator_no_show` → `delegate_work_order`; active load reports queue wait) |
| LOG-09 | Implemented and verified | `engine/delegation.ts#verifyTask` reviews any bound work order (including `transport_machine`) | `LOG-IMPL-09` (review recorded on a `transport_machine` order) |
| LOG-10 | Implemented and verified | `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` adds `destination` to `haul_load` | `LOG-IMPL-10` (`fallbackArgKeysFor('haul_load')` admits `destination`, `operator`, etc.) |
| LOG-11 | Implemented and verified | `engine/labor-system.ts#runNightDomainPasses` is exported (already landed in the tree; callers unchanged) | verified by `rg`/compile; covered by the existing Night pass tests |
| LOG-12 | Implemented and verified | `engine/labor-system.ts` removed the `housing === 'none'` -10 morale modifier; `engine/labor.ts#WorkerState.housing` doc now advisory-only | `LOG-IMPL-12` (housing `none` and unhoused Night morale equal) |

### Intentional behaviour changes

- GVW is now true gross vehicle weight = grain load + catalog `tare_lb` (30,000 lb), so the
  80,000 lb limit binds at the 25-short-ton payload. Payload checks stay grain-only; the
  spring frost axle check keeps its grain-only per-axle basis and is evaluated before the
  GVW/payload caps so a March haul reports `AXLE_FROST_LIMIT`.
- `HAUL_MIN_SKILL` is published as 0.6 to match the `machine_operator` specialty floor.
- A new reachable buyer `export_terminal` (420 km, outside the 150-mile CDL exemption) is
  in the market catalog.
- A missed delivery booking now lowers the bound driver's `performanceScore` and raises
  `incidentCount` once.
- `haul_load` fallback schema accepts the `destination` alias.
- `WorkerState.housing` no longer changes morale; no per-diem is simulated.

### Known unrelated failures observed while running scoped checks

- `tests/unit/entity-readiness/contractors-custom-hauling.test.ts` — phase-exclusive
  dispatcher enabling-tool expectation (`advance_one_day` vs `end_phase`) is outside this
  entity and unchanged by this work.
- `tests/unit/entity-readiness/equipment-second-grain-truck.test.ts` — `sell_spot`
  scheduling returns `PRECONDITION_FAILED` in the current dirty tree (other worker rewrite).
- The 365-day fixed-seed mega-run was not executed here (out of scope for targeted checks);
  no profitability claim is made.
