# Findings and fixes - yard-runoff ditch-contamination farmer

Ranked by severity. All findings are `source-verified`; no runtime probe was run. Summary:
Critical 0, High 1, Medium 2, Low 2.

---

## YRD-01 - Containment is hardcoded at the only Night caller, so routing never fires

- **Severity:** High
- **Evidence:** `src/farmbench/engine/scheduler/index.ts` calls
  `runNightAutomations(state, completedClock, seed)` with no containment argument
  (lines 2234-2241). `advanceDrainageNight`
  (`src/farmbench/engine/automation.ts`, lines 287-404) then defaults
  `yardRunoffTowardDitch` to false and `contained` to true (lines 323-324), so
  `yardRunoffRouting` (`src/farmbench/engine/tile-drainage.ts`, lines 686-708) always
  returns `routedToDitch: false, contaminationRisk: 0`. `runoffForField` is never reached
  on this path (`useRunoffAuthority` is never true).
- **Why it matters:** the central seam of the lens is dead at the only live call site; no
  rain, seed or field can produce yard routing or a contamination event.
- **Exact fix:** add a persisted yard record to `FarmState` (containment, direction and
  distance to ditch, impervious area) and pass it as `DrainageContainmentInput` from the
  scheduler. Derive `yardRunoffTowardDitch` from the yard geometry and the day's wind/rain
  rather than a caller flag, and set `useRunoffAuthority: true` when a yard exists.
- **Positive regression:** an uncontained yard on a 20 mm day produces
  `routedToDitch: true` with risk above 0.3.
- **Negative regression:** a contained yard stays at zero.

---

## YRD-02 - No yard containment state and no tool to contain the yard

- **Severity:** Medium
- **Evidence:** `DrainageContainmentInput` (`src/farmbench/engine/automation.ts`, lines
  276-280) is a parameter type only; no `FarmState` field stores containment, and no tool
  action sets or repairs it (`manage_water_ops`, `manage_storage` and `manage_pasture` were
  checked). `get_drainage_risk` reports field drainage, not yard state
  (`src/farmbench/tools/registry/observability.ts`, lines 2454-2510).
- **Why it matters:** even if the caller were fixed, the agent could not inspect, build or
  repair containment, so the "contain the yard" decision would not be actionable.
- **Exact fix:** add `yardRunoff: { contained: boolean; distanceToDitchM: number;
  buildupPct: number }` to state, plus `manage_water_ops action=yard_status` and
  `action=contain_yard` (capital cost, upkeep, real completion time), and include it in the
  observation with the last rain event.
- **Positive regression:** the status shows `contained: false` and `contain_yard` flips it
  with a posted cost.
- **Negative regression:** farms without a yard record are unchanged.

---

## YRD-03 - Contamination risk has no priced consequence or complaint

- **Severity:** Medium
- **Evidence:** `contaminationRisk` is read only inside `tile-drainage.ts`; the
  `YARD_RUNOFF_TO_DITCH` notice (`src/farmbench/engine/automation.ts`, lines 384-402)
  posts no money or standing. The community runoff complaint derives from eroding fields
  and `manure_runoff` violations only
  (`src/farmbench/engine/community.ts#causalComplaintSignals`, lines 1058-1086).
- **Why it matters:** even a routed yard would be notice-only; the agent has no incentive
  to contain.
- **Exact fix:** add yard contamination to `causalComplaintSignals` as a `runoff` signal
  (magnitude from `contaminationRisk`) or post a compliance violation with a fine, and
  attach the containment tool as `enablingTool` on the notice.
- **Positive regression:** a risk above 0.5 files a runoff complaint and moves standing.
- **Negative regression:** contained yards file nothing.

---

## YRD-04 - Yard-routed mass is not linked to waterway conveyance/sediment

- **Severity:** Low
- **Evidence:** `yardRunoffRouting` computes risk as
  `0.3 + rain/50 + nutrientLoad/100` (`src/farmbench/engine/tile-drainage.ts`, lines
  699-702) without `waterwayConveyanceShare` or `waterwaySedimentLossKgHa`; the waterway
  helpers are live only on the field path (`waterwaySedimentLossForField` in
  `src/farmbench/engine/agronomy.ts`, line 1490).
- **Why it matters:** the lens's "single conveyance share" does not connect the yard to the
  waterway model, so a maintained versus degraded ditch behaves identically for yard
  effluent.
- **Exact fix:** pass the field's conveyance share and slope into `yardRunoffRouting`,
  scale risk by conveyance, and add routed nutrients to the waterway sediment/condition
  loss.
- **Positive regression:** the same rain on a well-maintained waterway yields a different risk than on a degraded one.
- **Negative regression:** fields with no waterway keep the current risk.

---

## YRD-05 - No paired contained-vs-uncontained wet-year lens

- **Severity:** Low
- **Evidence:** no runner lens sets containment or fixes rain per arm.
- **Why it matters:** the profit stage cannot be measured, and with YRD-01 there is nothing to measure.
- **Exact fix:** after YRD-01/YRD-02, add a two-arm lens on one seed (contained vs uncontained) and publish contamination events, complaints, standing and NAV deltas.
- **Positive regression:** the uncontained arm reports a standing or cash loss.
- **Negative regression:** default runs are bit-identical.
