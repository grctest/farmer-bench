# Findings and fixes — solo DIY farmer (v2 re-analysis)

Ranked by impact on the no-hire strategy. Every status was re-derived from the current source; v1 line numbers were not trusted. "FIXED" means the current code and, where possible, a fixed-seed probe confirm the v1 defect is gone. "still-open" means the current code still contains the defect.

## Severity-ranked findings (current state)

| Rank | ID | Severity | Status | One-line finding |
|---|---|---|---|---|
| 1 | S1 | Critical | still-open | Injured solo owner is offered only hire/delegate alternatives; no owner-only fallback. |
| 2 | S10 | Critical | still-open | Shipped no-hire driver books zero crop revenue; docs and implementation-status claim it does not. |
| 3 | S11 | Critical | still-open | No fixed-seed no-hire year is profitable; no profit floor is enforced. |
| 4 | S2 | High | still-open | Hazardous field/livestock work never records owner exposure. |
| 5 | S3 | High | still-open | Convalescent `capacityMultiplier` is display-only; active work runs at nameplate rate. |
| 6 | S5 | High | still-open | Round budget silently auto-closes the phase on a successful call. |
| 7 | S6 | High | still-open | 21-day stale-pause cancel ignores owner injury; `autoResumeDecision` unwired. |
| 8 | S7 | High | still-open | Active orders never re-check operator qualification when injury rolls mid-order. |
| 9 | S4 | Medium | still-open | `effectiveCrew: 2` readout for one person; owner daily hours unenforced at activation. |
| 10 | S8 | Medium | still-open | `crewHint` nudges a no-hire agent to hire; no owner-capacity line in the observation. |
| 11 | S9 | Medium | still-open | Rejected crop sales lack a `reasons`/`enablingTool` mapping. |
| 12 | N1 | Medium | NEW | Reflection rounds charged on rejected calls; reading status can lock out `reflect`. |
| 13 | S12 | Low | still-open | External-labor boundary cannot be enforced by the harness. |
| 14 | N2 | Low | NEW | `end_day` on a quiet morning advances a second full day. |

---

## Critical

### S1 — Injured solo owner hits an unrecoverable dead end (still-open; v1 S1)
- **Evidence (current):** `src/farmbench/runner/dispatcher.ts#invokeToolCore:848-867` rejects `harvest_field` (heavy_machinery), `spray_field` (chemical_handling), and `bin_entry` with `OWNER_CAPABILITY_BLOCKED`, `alternatives: ['assign_task','delegate_work_order','hire_worker']`. The employed-worker predicates at `src/farmbench/tools/registry/delegation.ts:33,63,137,164,195,222,250` and `src/farmbench/tools/registry/labor.ts:623` make the first two uncallable; `hire_worker` is out of scope. `OWNER_CAPABILITY_TOOLS` (`src/farmbench/engine/owner-exposure.ts:137-143`) maps four tools, but `heat_work`/`night_work` capabilities have no tool mapping so those blocks are inert. **Improved since v1:** `blockedCapabilitiesFor` now maps exposure kind to the real capability (`src/farmbench/engine/labor-system.ts:193-211`), so the block is correctly attributed — it just has no usable escape.
- **Fix:** in `dispatcher.ts#invokeToolCore:848-867`, branch on `crewHired === 0`: return `alternatives: ['get_owner_status','end_day']` plus `expectedRecoveryDay` computed from `OWNER_RECOVERY_DAYS[severity]` (`src/farmbench/engine/wellbeing-system.ts:365-369`); never advertise unusable tools. Add an owner-only `rest_until_fit` tool that advances nights through the normal cascade while holding owner orders. Map `manage_livestock → livestock_handling` and night-work windows into the exposure/choice table.
- **Verify:** unit test injuring the owner at severity 2 with `crewHired === 0`, calling `harvest_field`, and asserting a usable owner-only alternative plus `rest_until_fit` advancing to `unavailable: false`.

### S10 — Shipped no-hire driver books zero crop revenue (still-open; v1 S10)
- **Evidence (current, re-run this audit):** `farmbench run --driver scripted_farm_year --seed 1` → `harvestedCropLots: 1`, `soldCropLots: 0`, `rejectedCropLots: 1`, `cropSaleRevenueCents: 0`, `collectedEggLots: 364`, `livestockSalesRevenueCents: 511619`, `profitCents: -5549834`. `src/farmbench/runner/scripted.ts:542-562` calls `sell_spot` with only `{ crop, quantity }` and marks `ELEVATOR_REJECTED` lots with no retry; there is no `dry_batch` or `scheduleHaul` in the file, while `src/farmbench/tools/registry/markets.ts:265-284` requires delivery or `scheduleHaul=true`. The tools themselves exist (`src/farmbench/tools/registry/storage.ts:413,770`; `markets.ts:267`), so it is a driver omission, not a missing tool.
- **Doc contradiction:** `lat.md/runner-scripts.md:11`, `lat.md/validity-evidence.md:11`, and `agent-readiness/implementation-status.md:45-47` all claim the driver now dries and delivers and books crop revenue on all seeds. The current artifact `docs/reference/scripted-year-baseline.json` records 0/3 profitable seeds and one harvested lot each. **This directly contradicts the brief's "grain sale dry+haul delivery in scripted driver — FIXED" claim; it is NOT present in the current code.**
- **Fix:** in `scripted.ts:542-562`, dry a wet lot with `manage_storage { action: 'dry_batch', lotId }`, retry `sell_spot` with `scheduleHaul: true`, and only mark rejected after retry; assert `cropSaleRevenueCents > 0`; regenerate the baseline with `bun run reference:year`; correct the three stale docs.

### S11 — No fixed-seed no-hire year is profitable (still-open; v1 S11)
- **Evidence (current):** `docs/reference/scripted-year-baseline.json` seeds 1/2/3 all `profitable: false` with profits −5,549,834 / −5,007,120 / −4,858,164¢. `scripts/check-reference-year.ts:40-49` checks only recorded-vs-computed `profitable`/`profitCents`, not a positive floor. `agent-readiness/implementation-status.md:182` records the open calibration item (~$50k/yr loss from $3,000/month household draw and $225/acre rent). **Fixed since v1:** the machinery NAV exploit and harvest undercount are gone (`fullConditionValueCents` basis, `yieldPotentialPerAcre × cumulativeQuality`), so the loss is now honest economics rather than a mint masking it.
- **Fix:** calibrate `src/farmbench/catalog/economics.ts#grossRevenueCentsPerAcre/#seedCostCentsPerAcre`, rent tiers (`lat.md/land-water.md`), and `src/farmbench/engine/yield.ts#yieldPotential/#harvestedYield` with external data; then add `profitCents > 0` to `scripts/check-reference-year.ts` for the fixed seeds and re-baseline under the golden/CHANGELOG protocol.

---

## High

### S2 — Hazardous owner work never records exposure (still-open; v1 S2)
- **Evidence:** `resolveOwnerExposure` has exactly two callers tree-wide — `src/farmbench/tools/registry/operations.ts:517` (bin entry) and `src/farmbench/tools/registry/labor.ts:837` (night chores via `assign_task`, unused by a solo agent). `src/farmbench/tools/registry/field-work.ts` and `src/farmbench/tools/livestock/registry-livestock.ts` never append. `ownerExposureHazard` (`src/farmbench/engine/owner-exposure.ts:111-134`) therefore returns `severityBoost: 0` and no cause for normal field work; `blockedCapabilitiesFor(undefined)` defaults to `['heavy_machinery']` (`src/farmbench/engine/labor-system.ts:208-209`). PPE (`ppeHazardFactor`) cannot affect field-work injury risk.
- **Fix:** call `resolveOwnerExposure` at spray/harvest/livestock-handling completion with the proper `kind` and `guarded` from PPE/cert/safety status; make `OWNER_CAPABILITY_TOOLS` the single source of truth for recording and blocking.
- **Verify:** `harvest_field` appends an `OwnerExposureEvent`; `ownerExposureHazard` returns a mapped cause and non-zero `severityBoost` for two unguarded events.

### S3 — Convalescent capacity multiplier is display-only (still-open; v1 S3)
- **Evidence:** `ownerCapacityMultiplier` (`src/farmbench/engine/wellbeing-system.ts:386-396`) is referenced only at line 460 inside `ownerStatusPayload`. The active scheduler's productive-hours formula uses only fatigue slip (`src/farmbench/engine/scheduler/index.ts:381-383`), and `W-owner` qualification checks only `isOwnerUnavailable` (185-189). Observation uses binary `laborFactor` (`src/farmbench/engine/observe.ts:891-894`). The multiplier is also present in `get_action_capacity`'s `ownerStatus` (`src/farmbench/tools/registry/scheduler.ts:175-178`) but does not change work.
- **Fix:** thread `ownerStatusPayload().capacityMultiplier` into `runScheduler` productive hours and into `availableCrewHours`/`phaseCapacity` (`src/farmbench/engine/scheduler/capacity.ts:164-197`); replace binary `laborFactor` with the multiplier in the observation.
- **Verify:** for `recoveryDaysRemaining > 0`, work-order progress per tick is strictly less than for a fit owner with identical state.

### S5 — Round budget silently truncates each phase (still-open; v1 S5)
- **Evidence:** `src/farmbench/engine/clock.ts:20-49` (5/4/4/0), `:52-58` (reflection 3, 16/day). `src/farmbench/runner/dispatcher.ts#closePhaseAtRoundLimit:528-587` advances the phase when `roundsUsed >= maxRounds` and `invokeTool` (669-677) attaches it to the successful envelope. **Probe (seed 1):** the 5th morning call returned `OK` with envelope `phaseClosed.reason === 'round_budget_exhausted'` and the clock already in afternoon; a 6th call would get `ROUND_BUDGET_EXHAUSTED` (`dispatcher.ts:745-758`). **Improved since v1:** the provider prompt now tells the agent the budget and to batch reads (`src/farmbench/providers/prompt.ts:91-95`), but the silent auto-close remains and the observation has no round field.
- **Fix:** stop auto-closing on the successful call; return `roundsLeft: 0` / `phaseClosing: true` and require explicit `end_phase`. If auto-close stays, add `roundsLeft === 1` advisories on every envelope and `rounds` to `Observation`.

### S6 — 21-day carry-over cancels orders during owner recovery (still-open; v1 S6)
- **Evidence:** `src/farmbench/engine/scheduler/index.ts:961-967` cancels `paused_operator` orders at `>= 21` days with reason `stale_paused_order`, no owner-injury exception; `src/farmbench/engine/scheduler/carry-over.ts:20` mirrors the cap. `autoResumeDecision` (`carry-over.ts:330-384`) is invoked only from its own helper (393) — no night-scheduler call site. `OWNER_RECOVERY_DAYS` severity 2/3 = 21/45 nights (`src/farmbench/engine/wellbeing-system.ts:365-369`).
- **Fix:** skip stale-pause cancel when `isOwnerUnavailable(...)` and the order is owner-operated; add a `paused_owner_injury` status that suspends the auto-cancel clock until recovery, wire `autoResumeDecision` into the night scheduler, and publish `expectedResumeDay`.
- **Verify:** severity-2 injury + owner order, advance 22 days, assert still resumable.

### S7 — Active orders ignore owner injury mid-operation (still-open; v1 S7)
- **Evidence:** `src/farmbench/engine/scheduler/index.ts#runScheduler:330-446` checks only field trafficability and machine condition for active orders. `operatorQualifiedForOperation` (177-218, now returning `!isOwnerUnavailable` for `W-owner` at 185-189) is consulted only when booking/promoting queued orders (505-523, 558-573) and repair auto-resume (838-848). **Partially improved since v1:** `W-owner` is no longer unconditionally qualified, but the active loop still never re-checks.
- **Fix:** re-check `operatorQualifiedForOperation` for every active order at the top of the loop; on failure call `pauseWorkOrder(order, 'operator', 'owner unavailable', ...)` and emit a notice.

---

## Medium

### S4 — Default capacity assumes two crew (still-open; v1 S4)
- **Evidence:** `DEFAULT_CAPACITY_RESOURCES.crew = 2` (`src/farmbench/engine/scheduler/capacity.ts:34-38`) is a floor; `capacityResourcesForState` uses `Math.max(base.crew, 1 + employed)` (65), so zero employed → `effectiveCrew: 2`. **Probe:** `crew: 2, effectiveCrew: 2, crewHours: 12, availableCrewHours: 11.66, schedulableCrew: 1`. `SUSTAINABLE_DAILY_HOURS = 10` / `REST_DAY_AFTER_DAYS = 7` (`src/farmbench/engine/wellbeing-system.ts:11,14`) are not enforced at activation. **Improved since v1:** capacity now derives from state and crop work binds/queues (`src/farmbench/tools/registry-work-orders.ts:1445`), with repair auto-resume (`src/farmbench/engine/scheduler/index.ts:795-854`), so the loop functions — but the readout is still misleading.
- **Fix:** derive solo crew as `1` in `capacityResourcesForState`/`get_action_capacity`; add `ownerHoursBudget`/`ownerHoursUsed` to `get_action_capacity` and reject activations beyond the daily owner-hour budget.

### S8 — `crewHint` and owner alternatives mislead a no-hire agent (still-open; v1 S8)
- **Evidence:** `src/farmbench/engine/observe.ts:850-852` unconditionally emits `crewHint: 'crew: 0 hired — call hire_worker before delegating work'`; `owner` view (882-914) is conditional on an injury/lifecycle seam, uses binary `laborFactor` (891-894), `coverageHint` "cover X% with hired hands" (904), and hire/delegate `alternatives` (908-911). **Probe:** `crewHired=0`, `crewHint` as above, `ownerView=absent` on a healthy farm. **Improved since v1:** opportunities are now four rich objects with `id`/`tool`/`label`/`requires` (841-848).
- **Fix:** strategy-aware crewHint; always populate `readiness.owner` from `ownerStatusPayload`; owner-only recovery alternatives when `crewHired === 0`.

### S9 — Rejected crop sales lack an actionable next step (still-open; v1 S9)
- **Evidence:** `src/farmbench/tools/registry/markets.ts#sellSpot` returns `ELEVATOR_REJECTED` (358) and `INVALID_SALE` (110,184,209,698,1410) with no `enablingTool`. The delivery branch does supply a `reason` string naming `haul_load/settle_elevator/scheduleHaul` (273-281), so this is a partial improvement over v1, not a full fix.
- **Fix:** add `reasons` and `enablingTool: 'manage_storage' | 'haul_load' | 'schedule_delivery'` to the rejection data, mirroring `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`.

### N1 — Reflection rounds charged on rejected calls; `reflect` can be locked out (NEW)
- **Evidence (probe):** with `reflectionPhase === true`, `get_action_capacity` and `get_owner_status` returned `PHASE_NOT_ALLOWED` but still consumed reflection rounds (rejected envelopes default to `chargeRound: true` in `src/farmbench/runner/dispatcher.ts#rejectedToolEnvelope`), `get_memory` returned `OK`, and then `reflect` itself returned `PHASE_NOT_ALLOWED` because `MAX_REFLECTION_ROUNDS = 3` had auto-closed reflection (`closePhaseAtRoundLimit:528-587`, clock advanced to morning). The agent can lose the reflection exit by checking status.
- **Fix:** do not charge reflection rounds for rejected read-only calls, or exempt `get_owner_status`/`reflect` from the reflection budget; surface `roundsLeft` in the reflection observation.

---

## Low

### S12 — External-labor boundary not enforceable (still-open; v1 S13)
- **Evidence:** `hire_contractor` (`src/farmbench/tools/registry/machinery.ts:680`) and `hire_worker` (`src/farmbench/tools/registry/labor.ts:67`) have no availability predicate; dispatcher offers `hire_worker` as the injured-owner alternative (`src/farmbench/runner/dispatcher.ts:861`). No `allowExternalLabor` token in run config or observation.
- **Fix:** add `runConfig.allowExternalLabor` gating those two tools plus `assign_task`/`delegate_work_order`, publish the flag in `Observation`, and emit `NO_CREW` (not `PHASE_NOT_ALLOWED`) for employed-gated tools when `crewHired === 0`.

### N2 — `end_day` on a quiet morning advances a second full day (NEW; noted in v1 stage 3)
- **Evidence:** `src/farmbench/runner/phase-controller.ts#closeDayIfReflecting:83-100` documents it; probe observed day 2 morning → day 3 morning after `end_day` on a non-reflecting morning.
- **Fix:** add an explicit `advanceOneDay` tool or make `end_day` reject outside reflection with `NOT_IN_REFLECTION` and a `skippedDay` preview.

---

## v1 finding-by-finding status (all 13)

| v1 ID | Title | Current status | Evidence |
|---|---|---|---|
| S1 | Injured owner dead end | still-open | `dispatcher.ts:848-867` alternatives unchanged; cause mapping improved (`labor-system.ts:193-211`). |
| S2 | Hazardous work never records exposure | still-open | only `operations.ts:517` + `labor.ts:837` call `resolveOwnerExposure`. |
| S3 | Convalescent capacity display-only | still-open | `wellbeing-system.ts:386-396,460` only; scheduler progress uses slip only (`index.ts:381-383`). |
| S4 | Default capacity assumes 2 crew | still-open (improved) | `capacity.ts:34-38,65`; probe `effectiveCrew:2`; bind/queue + repair resume FIXED. |
| S5 | Round budget silent truncation | still-open (prompt guidance FIXED) | `clock.ts:20-58`; `dispatcher.ts:528-587,669`; probe confirmed. |
| S6 | 21-day carry-over cancels during recovery | still-open | `scheduler/index.ts:961-967`; `carry-over.ts:20,330-384` unwired. |
| S7 | Active orders ignore injury | still-open (W-owner qualification improved) | `scheduler/index.ts:330-446` no recheck; 185-189 now checks unavailability. |
| S8 | crewHint / owner alternatives mislead | still-open (opportunities FIXED) | `observe.ts:850-852,882-914`; opportunities at 841-848. |
| S9 | Rejected crop sales not actionable | still-open (partial reason string) | `markets.ts:358,273-281` no `enablingTool`. |
| S10 | Shipped driver zero crop revenue | still-open | re-run: `soldCropLots:0`, `cropSaleRevenueCents:0`; docs/status contradict. |
| S11 | No profitable fixed-seed no-hire year | still-open (NAV mint FIXED) | baseline 0/3 profitable; no floor in `check-reference-year.ts:40-49`. |
| S12 | Doc drift about reference baseline | still-open | `lat.md/runner-scripts.md:11`, `lat.md/validity-evidence.md:11`, `implementation-status.md:45-47`. |
| S13 | External-labor boundary unenforceable | still-open | `machinery.ts:680`, `labor.ts:67` ungated; `dispatcher.ts:861`. |

## Findings fixed since v1 (verified in current code)

- **F1 Owner-only night passes.** `src/farmbench/engine/labor-system.ts#runNightDomainPasses:535-556` called on both paths (595, 927). Greenhouse, hatchery, layer, forage, processing, and value-added night seams now advance on solo farms.
- **F2 Work-order recovery alerts.** `src/farmbench/engine/observe.ts:654-659` names `repair_machine` then `activate_work_order` for machine-breakdown pauses.
- **F3 Capacity/work-order honesty.** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:49`, `src/farmbench/tools/registry/scheduler.ts:106-112`, `src/farmbench/tools/registry-work-orders.ts:1445` (queue rather than phantom charge), `src/farmbench/engine/scheduler/index.ts:795-854` (repair auto-resume).
- **F4 Provider guidance / schemas / transcript caps.** `src/farmbench/providers/prompt.ts:91-95,100-119,213-221`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **F5 Observation opportunities + deadlines.** `src/farmbench/engine/observe.ts:841-848` (4 objects with id/tool/label/requires).
- **F6 Husbandry fee postings and general stability.** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:395,577,738,801` (cash from freshly posted ledger); `uniqueNoticeId` dedup, quality clamps, balanced postings, caller-trusted money exploits closed (implementation-status third pass).
- **F7 Premiums reach cash / per-product units.** `src/farmbench/engine/market-sale-paths.ts:21,73-75,121-128` extended grade table and settled-lot value; `sell_product` crop redirect; `process_livestock` cull/meat lots.

## Evidence appendix

- Design docs: all non-test `lat.md/*.md` plus root `README.md` read in full.
- Current-state docs: `agent-readiness/implementation-status.md`, `CHANGELOG.md`, `agent-readiness/solo-diy-farmer/*` (reference only).
- Probes (seed 1): `/tmp/opencode/probe-solo-diy-farmer.ts` (capacity `effectiveCrew:2`/`crewHours:12`; 4 opportunities; crewHint; round-budget auto-close on 5th call; reflection gating; `end_day` skip-day), `/tmp/opencode/probe-solo-wo.ts` (frost gate with `W-owner`; no owner injury).
- Shipped driver: `/workspace/.tools/bun run farmbench run --driver scripted_farm_year --seed 1` → profit −5,549,834¢, 0 sold / 1 rejected crop lot, 0¢ crop revenue, 511,619¢ egg revenue.
- No live model provider was used; no hire/delegate/contractor tool was invoked in any probe.
