# Findings and fixes — solo DIY farmer (v5, source-only)

Severity: **Critical** blocks the strict persona goal or materially misleads the benchmark; **High** is a real state/behavior/integrity defect on the solo path; **Medium** is misleading discovery/planning or an exposed dead path; **Low** is an ergonomics/advisory residual.

All evidence below is current-source or committed-artifact evidence. No runtime probe was executed.

## Open findings

| ID | Severity | Status | Stage(s) | Finding |
|---|---|---|---|---|
| F01 | Critical | PARTIAL (prior S11) | 6, 7 | Strict fixed-seed solo profitability is not established; seed 1 loses 470,673¢. |
| F02 | High | NEW | 2, 3, 6, 7 | Machine capability and fleet-slot accounting are not physical; the driver harvests with a utility tractor. |
| F03 | High | NEW | 3, 4, 5 | Generic work-order paths bypass owner `blockedCapabilities`. |
| F04 | High | NEW | 3, 4, 5 | `resume_work_order` accepts an unknown operator that bypasses qualification and owner capacity. |
| F05 | High | NEW | 3, 5 | Terminal horizon guard is incomplete; at-boundary transitions can overshoot. |
| F06 | High | NEW (residual of S4/NEW-2) | 3, 4, 6 | Owner hours and hero/rest policy are not a single enforced budget. |
| F07 | High | PARTIAL (prior S2) | 3, 4 | Hazardous exposure is recorded at booking time and misses queued work. |
| F08 | High | NEW | 7 | Ancillary income is caller-priced and does not consume owner hours. |
| F09 | High | NEW | 4, 5 | Multi-day rest does not wake for critical standard-run hazards. |
| F10 | Medium | PARTIAL | 2, 6 | Contractor paths include cash-only, no-effect, and never-settled behavior. |
| F11 | Medium | PARTIAL (prior S8/NEW-3 residual) | 1, 4, 6 | Orientation names nonexistent tools and overstates usable capacity. |
| F12 | Medium | PARTIAL (prior NEW-1) | 1, 4, 5 | Recovery alternatives and expected recovery day are not reliably actionable. |
| F13 | Medium | NEW | 3 | Rejected/invalid crop-work creation can leave mutated proposed/queued state. |
| F14 | Medium | NEW | 3, 4 | `verify_field` ignores owner gates and does not consume stated machine/base hours. |
| F15 | Medium | NEW | 4, 6 | Routine livestock work is misclassified as confined-space exposure. |
| F16 | Medium | PARTIAL (prior S6) | 5 | Recovered owner orders survive but require an undiscoverable manual resume. |
| F17 | Medium | NEW | 2, 7 | Starting annual rent is multiplied by an unexplained `0.12`. |
| F18 | Medium | REGRESSED (prior S12) | 7 | Reference-profit prose still quotes the previous artifact values. |
| F19 | Low | NEW | 6 | Harvest-logistics cart/crew/straw records are advisory-only. |
| F20 | Low | NEW | 5 | `pause_work_order` ignores the published pause-reason classifier. |

---

## F01 — Critical — PARTIAL — Strict solo profit is not established

**Evidence.** `docs/reference/scripted-year-baseline.json:16` records seed 1 profit −470,673¢ and seeds 2–3 +883,993¢/+1,511,275¢. `src/farmbench/runner/scripted.ts:28` requests 8,500¢/day ancillary income; `:217` selects the first fleet machine for field work; `src/farmbench/engine/scenario.ts:319` applies the rent `0.12` factor. The artifact has no farm-only profit, realized ancillary balance, or machine-use breakdown.

**Impact.** The strict goal “positive NAV from one person's farm work” is not proven, and seed 1 fails even for the shipped driver.

**Exact fix.** Publish a strict no-hire/no-contractor/no-ancillary reference with farm operating profit, machine IDs, and owner hours; fix F02/F08/F17 first, then regenerate under the reference/golden protocol.

**Verification.** A committed strict-solo artifact shows positive recomputed NAV for the declared seed set, with all non-farm income excluded and machine/owner accounting auditable.

## F02 — High — NEW — Machine capability and fleet slots are not physical

**Evidence.** `capacityResourcesForState` counts every serviceable fleet record (`src/farmbench/engine/scheduler/capacity.ts:86`). `activateOperationWorkOrder` only hard-checks bound capability for spray/harvest and accepts an incapable bound machine if another owned machine is capable (`src/farmbench/tools/registry-work-order-activation.ts:561`). Queued dispatch selects any free machine (`src/farmbench/engine/scheduler/index.ts:701`). The driver passes `machines[0]` to harvest (`src/farmbench/runner/scripted.ts:217`, `:628`); the opening first record is the utility tractor (`src/farmbench/catalog/data/equipment.json:881`). Fuel uses the bound machine (`src/farmbench/engine/machinery-system.ts:431`).

**Impact.** Trucks/tractors can perform incapable operations; attachments inflate slots; harvest fuel/wear are charged on the 7 L/h tractor instead of the 32 L/h combine; implement wear is missed.

**Exact fix.** Add a fleet classifier and one `machineCanPerform` resolver used by activation, auto-binding, queue dispatch, and resume. Derive slots only from operable power units/self-propelled machines and require the actual implement/header chain.

**Verification.** A truck cannot plant; a utility tractor cannot harvest; observed slots exclude attachments; fuel/wear post to the combine/header path.

## F03 — High — NEW — Owner capability blocks are bypassable

**Evidence.** `OWNER_CAPABILITY_TOOLS` maps four direct tools (`src/farmbench/engine/owner-exposure.ts:137`). `operatorQualifiedForOperation` checks unavailability/fatigue but not `blockedCapabilities` (`src/farmbench/engine/scheduler/index.ts:218`). `start_work_order`, `activate_work_order`, and `resume_work_order` have no owner-capability mapping.

**Impact.** A convalescent owner blocked from heavy machinery/chemical handling can schedule, activate, or resume the same work through generic tools.

**Exact fix.** Add operation-required owner capabilities to `operatorQualifiedForOperation` and enforce them in activation, queue dispatch, resume, and direct-tool dispatch from one shared map.

**Verification.** Every route refuses blocked capabilities with `OWNER_CAPABILITY_BLOCKED`; no generic scheduler route bypasses the direct-tool result.

## F04 — High — NEW — Fabricated operators can progress work

**Evidence.** `resume_work_order` checks only that `operatorId` is non-empty (`src/farmbench/tools/registry/scheduler.ts:1110`) and hard-codes `operatorAvailable:true` (`:1231`). `runScheduler` skips qualification when `knownOperator` is false (`src/farmbench/engine/scheduler/index.ts:448`).

**Impact.** A paused order can run under an invented identity, bypassing injury, fatigue, capacity, employment, and owner-multiplier checks.

**Exact fix.** Resolve the operator to `W-owner` or an employed worker; reject unknown/busy/unqualified operators before mutation; never treat unknown identity as qualified.

**Verification.** Unknown operator strings return `NO_OPERATOR`; injured/busy operators cannot resume; progress always applies the correct capacity factor.

## F05 — High — NEW — Terminal horizon guard is incomplete

**Evidence.** Plain `end_phase` horizon guard excludes any `wake_in_days` (`src/farmbench/runner/dispatcher.ts:1195`); `parseSleepRequest` ignores values ≤1 (`src/farmbench/runner/phase-controller.ts:53`); `advance_one_day` has no at-terminal guard (`dispatcher.ts:1251`); `invokeBatch` makes only `end_phase`/`end_day` final-only, not `advance_one_day` (`dispatcher.ts:1571`); sleep clamps zero remainder to one (`:724`); budget auto-close advances directly (`:664`). Season scoring uses the resulting state (`src/farmbench/season/attempt.ts:471`).

**Impact.** A normal final-day transition to the target morning is valid, but at-terminal or malformed-batch calls can advance past the target and score extra production/settlement.

**Exact fix.** Centralize an absolute-day transition guard and call it before every phase/day/sleep/budget transition; make `advance_one_day` final-only in batches; return `LIMIT_REACHED` without moving when already at the horizon.

**Verification.** Every transition route stops exactly at `horizonEndAbsoluteDay`; repeated or batched day advances cannot overshoot; `simulatedDays` never exceeds the declared horizon.

## F06 — High — NEW — Owner labor and hero/rest policy are not truthful

**Evidence.** Labor adds a fixed two hours per active/paused order-phase (`src/farmbench/engine/labor-system.ts:576`). Direct chores and base verification do not consistently add hours; ancillary income never adds hours. `heroScheduleDetected` has no production caller (`src/farmbench/engine/wellbeing-system.ts:222`); `REST_DAY_AFTER_DAYS` only drives a recommendation (`:259`).

**Impact.** Paused work is charged while completed/direct work can be free; normal solo field work stays below the sustainable threshold; fatigue/rest constraints are largely inert.

**Exact fix.** Create one owner-labor ledger fed by actual productive hours and direct chore costs; exclude no-progress pauses; enforce remaining daily hours and rest policy before new work.

**Verification.** Owner hours reconcile across field work, chores, verification, and ancillary work; overload/rest recommendations alter acceptance or capacity as specified.

## F07 — High — PARTIAL — Exposure timing is wrong

**Evidence.** Dispatcher exposure runs only for handler code `OK` (`src/farmbench/runner/dispatcher.ts:1440`). Queued hazardous work records nothing; accepted active work records exposure before progress and even if cancelled. The scheduler has no exposure hook.

**Impact.** Night injury probability is not based on hazardous work actually performed.

**Exact fix.** Record exposure on actual hazardous progress, once per worked order/action/day; remove or reconcile booking-time exposure.

**Verification.** Queued-but-unworked orders create no exposure; progressed orders create exactly one; cancelled unworked orders create none.

## F08 — High — NEW — Ancillary income is caller-priced and hour-free

**Evidence.** With no posted offers, `record_ancillary_income` uses caller `rateCents`/`units` (`src/farmbench/tools/registry/finance.ts:1657`, `:1719`), posts `custom_work` income (`:1925`), checks hours against a constant 12 (`:1734`), and never updates `workedHoursToday`.

**Impact.** A solo agent can earn capped custom-work cash without an offer or opportunity cost; the reference's profitability is materially affected.

**Exact fix.** Require a posted state-derived offer; derive payable rate/units from it; charge owner hours to the shared ledger and enforce remaining capacity.

**Verification.** Unlisted caller income is rejected; listed income consumes owner hours; farm-only profit excludes custom work.

## F09 — High — NEW — Rest wake blind spots

**Evidence.** `criticalWakeAlerts` filters only zone stress, pen health, and withdrawal (`src/farmbench/engine/realism/zone-observation.ts:58`). Critical feed alerts (`src/farmbench/engine/livestock-reserves.ts:790`), payables, incidents, power, and machinery are absent. Standard runs have no zones/cohorts.

**Impact.** `rest_until_fit` and multi-day sleep can pass through starvation, missed payments, or unresolved incidents.

**Exact fix.** Build wake IDs from all critical operational/finance alerts, with stable deduplication and explicit severity rules.

**Verification.** Critical feed, payable, incident, and power alerts interrupt sleep; ordinary informational alerts do not.

## F10 — Medium — PARTIAL — Contractor paths are not consistently functional

**Evidence.** Legacy contractor hire charges without an order/effect (`src/farmbench/tools/registry/machinery.ts:900`). Immediate haul/truck/bale/plant/drill only record completion (`:1236`); immediate spray is safely rejected (`:974`). Future items are stored (`:1149`), but `settleDueContractorBookings` has no production caller (`src/farmbench/engine/coop-system.ts:402`). Contractor fuel/wear hit an owner machine (`machinery.ts:1330`).

**Impact.** The exposed custom-work boundary can take cash without equivalent work or leave bookings forever pending.

**Exact fix.** Remove/reject the legacy sink; reject unsupported immediate services; persist full effect inputs and wire the existing settler into Night; never wear owner equipment for contractor work.

**Verification.** Every contractor call either performs and settles the advertised work or rejects without cash/state effect; due bookings settle once.

## F11 — Medium — PARTIAL — Orientation discovery/capacity defects

**Evidence.** `reserveAlerts` names unregistered `feed_livestock` (`src/farmbench/engine/livestock-reserves.ts:796`); `domainObservationAlerts` names action alias `supplement_minerals` as a tool (`src/farmbench/engine/observe-alerts.ts:1237`). Compact capacity uses raw resource counts (`src/farmbench/engine/observe-views.ts:1958`); owner `laborFactor` is binary (`src/farmbench/engine/observe.ts:1353`).

**Impact.** The opening herd's critical feed alert sends the agent to a nonexistent tool; injury readouts can overstate capacity.

**Exact fix.** Validate every `enablingTool` against the registry; publish effective reserve-adjusted capacity and a healthy-owner capacity block.

**Verification.** All advertised tools resolve; observed slots/hours match dispatch under fit, injured, and convalescent states.

## F12 — Medium — PARTIAL — Recovery guidance is not phase/year aware

**Evidence.** `blockedAlternatives` includes `end_day` whenever registered (`src/farmbench/tools/tool-codes.ts:120`), but it rejects outside reflection (`src/farmbench/runner/dispatcher.ts:1225`). Observation uses unfiltered `ownerRecoveryGuidance` (`src/farmbench/engine/observe.ts:1371`); its list always includes `rest_until_fit`/`end_day` (`src/farmbench/engine/wellbeing-system.ts:505`). `expectedRecoveryDay` does not wrap years (`:517`).

**Impact.** Agents can be told to call unavailable or phase-invalid recovery actions and receive a wrong date near year end.

**Exact fix.** Derive alternatives from phase and actual availability; offer `advance_one_day` outside reflection; compute recovery with absolute days.

**Verification.** Every advertised alternative succeeds in the current phase; expected dates remain correct across year boundaries.

## F13 — Medium — NEW — Rejected crop-work creation mutates state

**Evidence.** `bindRunnableCropWorkOrder` returns the proposal-bearing state on total machine failure (`src/farmbench/tools/registry-work-order-zones.ts:358`). `maybeActivateCropWorkOrder` turns any activation failure into `QUEUED` (`src/farmbench/tools/registry-work-orders.ts:1511`), including hard safety/capability failures.

**Impact.** Rejected planting leaves stale proposed work; invalid work can bypass creation-time gates and execute later.

**Exact fix.** Make crop-work creation transactional; queue only capacity failures; preserve hard rejection codes and pre-call state.

**Verification.** Rejected creates leave state unchanged; only capacity rejections queue; queued dispatch revalidates all hard gates.

## F14 — Medium — NEW — Verification bypasses gates and cost

**Evidence.** `verify_field` accepts `W-owner` without availability/capability checks and immediately completes a synthetic order (`src/farmbench/tools/registry/scheduler.ts:509`). It never applies machine wear/fuel; only missing-record rework adds owner hours (`src/farmbench/tools/registry/scheduler-verification.ts:47`).

**Impact.** An unavailable owner can verify, and the advertised machine-condition/base-hour cost is absent.

**Exact fix.** Route verification through shared owner/machine qualification and post actual owner hours, fuel, and wear once.

**Verification.** Unavailable/blocked owners cannot verify; machine condition and owner hours decrease by the published amount.

## F15 — Medium — NEW — Livestock exposure is misclassified

**Evidence.** Every successful `manage_livestock` call maps to `confined_space` (`src/farmbench/runner/dispatcher.ts:157`), which blocks `bin_entry` (`src/farmbench/engine/labor-system.ts:201`), while the tool map requires `livestock_handling` (`src/farmbench/engine/owner-exposure.ts:137`).

**Impact.** Feeding/inspection can cause a respiratory/bin-entry injury unrelated to the action; the resulting block does not match the tool.

**Exact fix.** Derive exposure kind from the specific action; align cause, blocked capability, and required capability. Treat caller PPE flags as untrusted unless backed by stocked equipment.

**Verification.** Feed/water/inspect produce no confined-space exposure; genuine livestock-handling hazards block `livestock_handling`.

## F16 — Medium — PARTIAL — Recovered orders need manual resume

**Evidence.** Night changes `pausedReason` to `owner recovered` but leaves `paused_operator` (`src/farmbench/engine/scheduler/index.ts:1330`). Operator pauses are not auto-resumed; only machine-breakdown pauses have a special path (`:1025`). Generic paused-operator alerts have no enabling tool (`src/farmbench/engine/observe-views.ts:1693`).

**Impact.** Orders survive injury but can sit indefinitely after recovery unless the agent infers the correct call.

**Exact fix.** Emit a recovery alert naming `activate_work_order`/`resume_work_order`, or auto-resume after full re-validation when fit and unblocked.

**Verification.** Recovered owner orders are visibly actionable and resume exactly once when eligible.

## F17 — Medium — NEW — Starting rent factor

**Evidence.** Catalog annual rent is 22,500¢/acre for 40 acres (`src/farmbench/catalog/data/parcels.json:14`). `buildStartingState` multiplies by `0.12` (`src/farmbench/engine/scenario.ts:319`), yielding 108,000¢ rather than 900,000¢.

**Impact.** Annual fixed cost and opening lease liability are understated by 792,000¢.

**Exact fix.** Use the catalog annual product, or replace `0.12` with an explicitly sourced and documented adjustment.

**Verification.** Opening lease installments reconcile to the catalog annual rent and the payable wall shows the same total.

## F18 — Medium — REGRESSED — Reference prose drift

**Evidence.** Current artifact: −470,673 / +883,993 / +1,511,275¢ (`docs/reference/scripted-year-baseline.json:20`). Root `README.md:3`, `lat.md/validity-evidence.md:11`, `lat.md/agent-readiness.md:77`, and `lat.md/remediation-state.md:33` still quote −478,835 / +945,707 / +1,469,650¢.

**Impact.** Readers can mistake old values for current runtime evidence.

**Exact fix.** Update prose from the artifact whenever the reference is regenerated, or quote only stable qualitative results and link to the JSON.

**Verification.** A doc/artifact consistency check compares every published seed value to the JSON.

## F19 — Low — NEW — Harvest logistics are advisory-only

**Evidence.** Cart starvation, custom-crew bookings, and straw fate are stored (`src/farmbench/engine/harvest-logistics.ts:74`, `:111`, `:183`), but no production caller reads them. `strawFate` has no reader outside status/invariants.

**Impact.** Agents can pay for a crew or set logistics expecting throughput/residue effects that never occur.

**Exact fix.** Wire records into harvest throughput/residue settlement, or label them advisory and stop charging for crew bookings.

**Verification.** Each logistics action either changes settlement or is explicitly non-operational with no misleading charge.

## F20 — Low — NEW — Pause reason classifier is unused

**Evidence.** `pause_work_order` always passes pause kind `operator` (`src/farmbench/tools/registry/scheduler.ts:378`); `pausedKindForReason` exists (`src/farmbench/engine/scheduler/carry-over.ts:209`) but is not called.

**Impact.** A rain pause will not auto-resume and follows the wrong aging policy.

**Exact fix.** Classify the reason with `pausedKindForReason` and preserve the selected pause class.

**Verification.** `reason:'rain'` creates `paused_weather`; operator/machine reasons remain manual.

---

## Prior finding re-status

| Prior ID | Prior title | v5 status | Current evidence / residual |
|---|---|---|---|
| S1 | Injured solo-owner dead end | FIXED | Owner-only `rest_until_fit` and recovery alternatives exist; residuals F03/F04/F09/F12. |
| S2 | Hazardous work never records exposure | PARTIAL | Exposure choke exists, but timing and action attribution are wrong (F07/F15). |
| S3 | Convalescent capacity display-only | FIXED | Multiplier reaches `phaseCapacity` and productive hours; observation residual F11. |
| S4 | Solo capacity reports two crew | FIXED | `crew:1+employed`; owner-hours helper is consumed; enforcement residual F06. |
| S5 | Silent round truncation | FIXED | Advisories and `phaseClosed` are emitted; horizon residual F05. |
| S6 | Injury pause destroyed by 21-day cancel | PARTIAL | TTL exemption and auto-resume decision are wired; post-recovery actionability F16. |
| S7 | Active orders ignore injury | PARTIAL | Known `W-owner` is re-checked; blocked capabilities and unknown operators bypass it (F03/F04). |
| S8 | Misleading crew hint | FIXED | `crewStrategyHint` is solo-viable; owner-view residuals F11/F12. |
| S9 | Crop-sale rejection not actionable | FIXED | `ELEVATOR_REJECTED` names drying tool/action/target. |
| S10 | Scripted driver zero crop revenue | FIXED | Driver dries/retries/hauls; artifact records one harvested lot; economics residuals F01/F02. |
| S11 | No profitable fixed-seed solo year | PARTIAL | Current artifact is 2/3 profitable; seed 1 remains negative; no strict farm-only band. |
| S12 | Reference profitability doc drift | REGRESSED | Docs still quote pre-regeneration values (F18). |
| S13 | External-labor boundary unenforceable | FIXED | `allowExternalLabor` gates all four tools and returns `EXTERNAL_LABOR_DISABLED`. |
| N1 | Rejected reflection reads consume rounds | FIXED | Reflection read rejections are round-exempt. |
| N2 | `end_day` skips a quiet day | FIXED | Outside reflection returns `NOT_IN_REFLECTION`; `advance_one_day` is explicit. |
| NEW-1 | Unavailable `rest_until_fit` advertised | PARTIAL | Dispatcher filters availability; observation guidance remains unfiltered/phase-blind (F12). |
| NEW-2 | `ownerHoursForState` unwired | FIXED | Consumed by `get_action_capacity`. |
| NEW-3 | Tool-level observation lacks rounds | FIXED | Dispatcher attaches round telemetry to `get_observation`. |
| NEW-4 | Gated hire tools return generic phase code | FIXED | `EXTERNAL_LABOR_DISABLED` exists and is returned. |

## Recommended fix order

1. F04, F03, F05 — close identity, injury, and horizon bypasses that invalidate benchmark integrity.
2. F02, F06, F07, F15 — make machine capability, owner labor, and exposure truthful.
3. F08, F17 — remove caller-priced income and fixed-cost distortion; then address F01 with a strict reference.
4. F09, F12, F16 — make injury/rest/resume safe and discoverable.
5. F10, F11, F13, F14, F18 — remove dead paths, false hints, transactional leaks, and doc drift.
6. F19/F20 — clean up advisory/ergonomics residuals.
