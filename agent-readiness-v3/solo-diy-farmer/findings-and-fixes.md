# Findings and fixes — solo DIY farmer (v3 re-analysis)

Every status was re-derived from current source and, where applicable, a seed-1 dispatcher probe. v1/v2 line numbers were not trusted. "FIXED" means the current code (and often a probe) confirms the old defect is gone; "still-open" means the defect remains; "NEW" was surfaced by this audit. "Solo-critical" means it blocks or degrades an agent that never hires.

## Severity-ranked findings (current state)

| Rank | ID | Severity | Status | One-line finding |
|---|---|---|---|---|
| 1 | S11 | Critical | still-open | No fixed-seed no-hire year is profitable; no profit floor; needs external calibration. |
| 2 | S12 | Low | still-open | One stale profitability clause in `lat.md/validity-evidence.md:11`. |
| 3 | NEW-1 | Low | NEW | Convalescent owner with lingering block is advertised `rest_until_fit` while that tool is unavailable. |
| 4 | NEW-2 | Low | NEW | `ownerHoursForState` is defined but unwired; owner daily hours not surfaced/enforced. |
| 5 | NEW-3 | Low | NEW | Tool-level `get_observation` carries no `rounds` field although the option exists. |
| 6 | NEW-4 | Low | NEW | Gated hire tools return `PHASE_NOT_ALLOWED`, not a strategy-specific code. |
| 7 | S1 | Critical | FIXED | Injured owner has owner-only alternatives and a working `rest_until_fit` escape. |
| 8 | S10 | Critical | FIXED | Shipped driver dries/retries/hauls: 1 sold crop lot, 0 rejected, 439,926¢ crop revenue. |
| 9 | S2 | High | FIXED | Hazardous field/livestock work records owner exposure through a dispatcher choke. |
| 10 | S3 | High | FIXED | `ownerCapacityMultiplier` reaches scheduler progress and phase capacity. |
| 11 | S5 | High | FIXED | Round budget now warns before auto-close. |
| 12 | S6 | High | FIXED | Owner-injury pauses exempt the 21-day cancel; `autoResumeDecision` is wired. |
| 13 | S7 | High | FIXED | Active orders re-check qualification and pause with `paused_owner_injury`. |
| 14 | S4 | Medium | FIXED | Solo capacity reports 1 crew (was 2). |
| 15 | S8 | Medium | FIXED | `crewHint` is strategy-aware and solo-viable. |
| 16 | S9 | Medium | FIXED | Crop-sale rejections name `manage_storage`/`dry_batch` and target moisture. |
| 17 | N1 | Medium | FIXED | Rejected read-only reflection calls no longer consume the reflection budget. |
| 18 | S13 | Low | FIXED | `allowExternalLabor` run-config flag gates hire/delegate tools. |
| 19 | N2 | Low | FIXED | `end_day` outside reflection is rejected; `advance_one_day` is the explicit day step. |

Note: S12 is ranked low in severity despite being the only "still-open" v1/v2 item besides S11, because it is a one-line documentation contradiction. S11 is the only remaining functional blocker, and it is out of scope for a local code fix per the operator brief.

---

## Still-open findings

### S11 — No fixed-seed no-hire year is profitable (still-open; v1 S11 / v2 S11)
- **Evidence (current):** `docs/reference/scripted-year-baseline.json` seeds 1/2/3 all `profitable: false` with profits −5,634,594 / −5,100,325 / −4,928,778¢. Re-run confirmed seed 1 profit −5,634,594¢ with 439,926¢ crop and 496,332¢ egg revenue against 900,000¢ rent. `scripts/check-reference-year.ts:37-58` checks only recorded-vs-computed values, never `profitCents > 0`.
- **Fix (requires external data / product decision):** calibrate `src/farmbench/catalog/economics.ts#grossRevenueCentsPerAcre/#seedCostCentsPerAcre`, rent tiers (`lat.md/land-water.md`, `CALIBRATED` Story County bands), and `src/farmbench/engine/yield.ts#yieldPotential/#harvestedYield` so a correct 40-acre corn + 60-layer year clears costs under the 10h/day owner budget; then add `profitCents > 0` to `scripts/check-reference-year.ts` for the three fixed seeds and regenerate the baseline with `bun run reference:year` under the golden/CHANGELOG comparability protocol.
- **Verify:** all three baseline seeds report `profitable: true` after the reviewed economics change; `bun run reference:check` passes.

### S12 — Stale doc clause about reference-year profitability (still-open; v1 S12 / v2 S12)
- **Evidence (current):** `lat.md/validity-evidence.md:11` says "the shipped script is profitable on one of the three seeds" and later "the regenerated reference is therefore unprofitable on all three seeds." The current artifact is 0/3 profitable. `lat.md/runner-scripts.md:11` is now accurate about drying/hauling (that half of v2 S12 is FIXED).
- **Fix:** remove the stale clause from `lat.md/validity-evidence.md:11`; keep the reference scoped as reproducibility evidence, not a profitability claim (`README.md:5`).
- **Verify:** `lat check` plus manual read of `lat.md/validity-evidence.md`, `lat.md/runner-scripts.md`, and the baseline JSON show consistent numbers.

---

## NEW findings

### NEW-1 — Convalescent owner with lingering block is offered an unavailable escape (Low)
- **Evidence (probe):** injected `ownerInjury { unavailable: false, recoveryDaysRemaining: 6, blockedCapabilities: ['heavy_machinery'] }`. `harvest_field` returned `OWNER_CAPABILITY_BLOCKED` with `alternatives: ['get_owner_status','rest_until_fit','end_day']`, but `availableTools()` reported `rest_until_fit = false`. Cause: the dispatcher's alternatives are static (`src/farmbench/runner/dispatcher.ts:1048-1056`) while `rest_until_fit`'s `available:` requires `isOwnerUnavailable(...)` (`src/farmbench/tools/registry/labor.ts:445-448`), and `blockedCapabilities` persist into convalescence (`src/farmbench/engine/labor-system.ts:333,359-366`).
- **Fix:** in `dispatcher.ts#invokeToolCore:1048-1056`, derive alternatives from tools actually available to the session; for `crewHired === 0 && !isOwnerUnavailable && recoveryDaysRemaining > 0`, advertise `['get_owner_status','end_day']`. Alternatively widen the `rest_until_fit` predicate to `isOwnerUnavailable(...) || recoveryDaysRemaining > 0`.
- **Verify:** blocked convalescent call advertises only callable tools; a directly called `rest_until_fit` in that state either works or is not advertised.

### NEW-2 — Owner daily-hours helper is defined but unwired (Low; residual of S4)
- **Evidence:** `ownerHoursForState` (`src/farmbench/engine/scheduler/capacity.ts:165-176`) has exactly one occurrence tree-wide — its own definition. `get_action_capacity` reports `ownerStatus` but no `ownerHoursBudget`/`ownerHoursUsed` (`src/farmbench/tools/registry/scheduler.ts:162-235`), and activation past `SUSTAINABLE_DAILY_HOURS = 10` is not rejected. The core S4 defect (2-crew readout) IS fixed: probe `effectiveCrew: 1`.
- **Fix:** add `ownerHoursBudget`/`ownerHoursUsed` from `ownerHoursForState(state)` to `get_action_capacity`; in `src/farmbench/tools/registry-work-order-activation.ts`, reject activation when remaining daily owner hours are below planned hours with `REST_DAY_RECOMMENDED` after 7 consecutive days.
- **Verify:** with `crewHired === 0`, capacity reports 1 crew and the owner-hours fields; over-budget activation returns a typed rejection.

### NEW-3 — Tool-level observation carries no `rounds` field (Low; residual of S5)
- **Evidence:** probe `get_observation` returned `rounds: undefined`, although `buildObservation` accepts `options.rounds` (`src/farmbench/engine/observe.ts:1153`) and the provider prompt supplies it (`src/farmbench/providers/prompt.ts:222`). Dispatcher envelopes already carry `roundsUsed`/`roundsLeft`/`phaseClosing`/`ROUND_BUDGET_LOW` (`dispatcher.ts:192-214,587-620`).
- **Fix:** in `src/farmbench/tools/registry/observe.ts#get_observation`, pass a `rounds` option derived from `sessionOperatorTelemetry(session)` (`dispatcher.ts:524-552`).
- **Verify:** a tool-level observation in morning reports `{ used, left, max: 5, phase: 'morning' }`.

### NEW-4 — Gated hire tools return `PHASE_NOT_ALLOWED` (Low; residual of S13)
- **Evidence:** probe with `runConfig.allowExternalLabor = false` removed `hire_worker`, `hire_contractor`, `assign_task`, and `delegate_work_order` from `availableTools()`, but calling `hire_worker` returned `PHASE_NOT_ALLOWED`. The dispatcher has a `NO_CREW` code path for employed-gated tools (`dispatcher.ts:1106-1127`) that this case does not hit.
- **Fix:** add `EXTERNAL_LABOR_DISABLED` to `src/farmbench/tools/tool-codes.ts` and return it (with `reason: 'external labor disabled by run config'`) in `dispatcher.ts#invokeToolCore` whenever `externalLaborAllowed(state) === false` and the tool is one of the four gated tools.
- **Verify:** all four tools return the strategy-specific code with the flag off, and remain callable with it on.

---

## Findings FIXED since v2 (verified in current source)

- **S1 — Injured owner dead end.** `src/farmbench/runner/dispatcher.ts#invokeToolCore:1024-1063` returns owner-only alternatives (`get_owner_status`, `rest_until_fit`, `end_day`) with `expectedRecoveryDay` when `crewHired === 0`; `rest_until_fit` is registered (`src/farmbench/tools/registry/labor.ts:441-461`) and implemented (`dispatcher.ts:1263-1294`); `ownerRecoveryGuidance` (`src/farmbench/engine/wellbeing-system.ts:493-520`) supplies the same list. Probe: 21-night injury blocked `harvest_field` and `rest_until_fit` woke the owner fit-for-light-work on day 22. Residual NEW-1.
- **S2 — Hazardous work never records exposure.** `ownerExposureForTool` (`dispatcher.ts:154-190`) + `resolveOwnerExposure` choke (`dispatcher.ts:1368-1378`) record `spray_field`/`harvest_field`/`manage_livestock`/`bin_entry` on success; `ownerExposureHazard` (`src/farmbench/engine/owner-exposure.ts:111-134`) and nightly consume (`src/farmbench/engine/labor-system.ts:276-277,437`) close the loop; `guarded` uses `ppeHazardFactor`.
- **S3 — Convalescent capacity display-only.** `ownerCapacityMultiplier` is now consumed by `src/farmbench/engine/scheduler/capacity.ts:74-76,106,123-125` and `src/farmbench/engine/scheduler/index.ts:427-435`. Probe: convalescent `crewHours = 3.42` vs fit `6`.
- **S4 — Two-crew readout.** `capacityResourcesForState` uses `crew: 1 + employed` (`capacity.ts:71`). Probe: `effectiveCrew: 1`, `crewHours: 6`. Residual NEW-2.
- **S5 — Silent round truncation.** Envelopes expose `roundsUsed`/`roundsLeft`/`phaseClosing` and a `ROUND_BUDGET_LOW` advisory (`dispatcher.ts:192-214,587-620`); `closePhaseAtRoundLimit` still auto-closes on the successful call (`dispatcher.ts:803-825,643-702`) but is no longer silent. Residual NEW-3.
- **S6 — 21-day cancel destroys order book.** Night carry-over exempts `paused_owner_injury` orders while owner is unavailable and resets `pausedDay` (`src/farmbench/engine/scheduler/index.ts:1017-1036`); `autoResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts:330`) is wired into tools (`src/farmbench/tools/registry/scheduler.ts:898,1029`).
- **S7 — Active orders ignore injury.** Active loop re-checks `operatorQualifiedForOperation` and pauses with reason `paused_owner_injury` + `PAUSED_OWNER_INJURY` notice (`src/farmbench/engine/scheduler/index.ts:346-380`).
- **S8 — Misleading `crewHint`.** `crewStrategyHint` (`src/farmbench/engine/labour-management.ts:129-141`) is strategy-aware; probe: "a solo run is viable — hire_worker and delegation are optional"; observation publishes `allowExternalLabor` (`observe.ts:1152`). Residual: binary `laborFactor` / hired-hands coverage hint in the owner view (`observe.ts:1227-1243`).
- **S9 — Rejected crop sales not actionable.** `ELEVATOR_REJECTED` carries `enablingTool: 'manage_storage'`, `action: 'dry_batch'`, `targetMoisturePct` (`src/farmbench/tools/registry/markets.ts:363-376`).
- **S10 — Shipped driver zero crop revenue.** `src/farmbench/runner/scripted.ts:563-603` dries, retries, and hauls. Re-run: `soldCropLots: 1`, `rejectedCropLots: 0`, `cropSaleRevenueCents: 439926`.
- **S13 (v2 S12) — External-labor boundary unenforceable.** `allowExternalLabor` in run config gates `hire_worker` (`src/farmbench/tools/registry/labor.ts:77`), `hire_contractor` (`src/farmbench/tools/registry.ts:483`), delegation tools (`src/farmbench/tools/registry/delegation.ts:251`), and is published in observation (`observe.ts:1152`). Probe confirmed all four tools hidden with flag off. Residual NEW-4.
- **N1 — Reflection lockout.** Rejected read-only reflection calls are exempt from round charging (`dispatcher.ts#rejectedToolEnvelope:630-639`) and the reflection filter admits memory/reads/`reflect`/`end_day` (`dispatcher.ts:482-497`).
- **N2 — `end_day` skip-day.** `dispatcher.ts:1187-1211` returns `NOT_IN_REFLECTION` + `skippedDay` preview outside reflection; `advance_one_day` (`dispatcher.ts:1213-1261`, `registry/labor.ts:466-481`) advances exactly one day. Probe confirmed.

## Earlier fixes still holding (from v1/v2, re-verified)

- Owner-only night domain passes run on both paths: `src/farmbench/engine/labor-system.ts#runNightDomainPasses:535-556`, called at 588-599 and 927.
- Work-order recovery alerts name `repair_machine` then `activate_work_order` (`src/farmbench/engine/observe.ts`, recovery-alert block; `lat.md/tools.md#Observations`).
- Capacity/work-order honesty: `capacityResourcesForState` (`capacity.ts:55-78`), queue-instead-of-phantom-charge (`src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`), repair auto-resume (`src/farmbench/engine/scheduler/index.ts`).
- Provider prompt guidance and tool-arg cheat-sheet (`src/farmbench/providers/prompt.ts:91-95,100-119,213-222`); closed fallback schemas (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`).
- Opportunities with `id`/`tool`/`label`/`requires` and 60-day deadlines (`src/farmbench/engine/observe.ts:1142-1149`; `lat.md/tools.md#Observations`).
- Settled-value sale paths, per-product units, and caller-trusted price removal (`src/farmbench/engine/market-sale-paths.ts`; `lat.md/enterprise-economics.md#Chains and sale paths`); husbandry fee postings from a fresh ledger.

## Full v1/v2 finding-by-finding status

| v1 ID | v2 ID | Title | Current status | Evidence |
|---|---|---|---|---|
| S1 | S1 | Injured owner dead end | FIXED (+NEW-1) | `dispatcher.ts:1024-1063`; `labor.ts:441-461`; probe. |
| S2 | S2 | Hazardous work never records exposure | FIXED | `dispatcher.ts:154-190,1368-1378`. |
| S3 | S3 | Convalescent capacity display-only | FIXED | `capacity.ts:74-76,106`; `scheduler/index.ts:427-435`; probe. |
| S4 | S4 | Default capacity assumes 2 crew | FIXED (+NEW-2) | `capacity.ts:71`; probe `effectiveCrew:1`. |
| S5 | S5 | Round budget silent truncation | FIXED (+NEW-3) | `dispatcher.ts:192-214,587-620`; probe advisory. |
| S6 | S6 | 21-day cancel during recovery | FIXED | `scheduler/index.ts:1017-1036`; `registry/scheduler.ts:898,1029`. |
| S7 | S7 | Active orders ignore injury | FIXED | `scheduler/index.ts:346-380`. |
| S8 | S8 | `crewHint`/owner alternatives mislead | FIXED (residual) | `labour-management.ts:129-141`; `observe.ts:1152,1227-1243`. |
| S9 | S9 | Rejected crop sales not actionable | FIXED | `markets.ts:363-376`. |
| S10 | S10 | Shipped driver zero crop revenue | FIXED | `scripted.ts:563-603`; probe 439,926¢. |
| S11 | S11 | No profitable fixed-seed no-hire year | still-open | baseline 0/3; `check-reference-year.ts:37-58`. |
| S12 | S12 | Doc drift about reference baseline | still-open | `lat.md/validity-evidence.md:11`. |
| S13 | S12 | External-labor boundary unenforceable | FIXED (+NEW-4) | `allowExternalLabor` gating in labor/machinery/delegation/registry. |
| — | N1 | Reflection rounds charged on rejected reads | FIXED | `dispatcher.ts:630-639,482-497`. |
| — | N2 | `end_day` quiet-morning skip | FIXED | `dispatcher.ts:1187-1261`; probe. |

## Evidence appendix

- Design docs: every non-test `lat.md/*.md` plus root `README.md` read in full.
- Reference audits: `agent-readiness/solo-diy-farmer/*` and `agent-readiness-v2/solo-diy-farmer/*` read for context only.
- Probes (seed 1, public dispatcher): `/tmp/opencode/probe-solo-diy-farmer-v3.ts` (orientation/capacity, round advisories, `end_day`/`advance_one_day`, injected injured and convalescent owner, external-labor flag) and `/tmp/opencode/probe-solo-diy-farmer-v3b.ts` (`order_input`, `plant_field` with `W-owner`, `FROST_RISK` gate). No live model provider and no hire/delegate/contractor tool was invoked in any season probe.
- Shipped driver: `/workspace/.tools/bun run farmbench run --driver scripted_farm_year --seed 1` → profit −5,634,594¢, 1 sold / 0 rejected crop lots, 439,926¢ crop revenue, 496,332¢ egg revenue.
- Scope guardrails honored: household draw/illness narrative/retirement/succession and foreman tech trees were not audited; owner fatigue/injury audited only as tool-availability and capacity constraints.
