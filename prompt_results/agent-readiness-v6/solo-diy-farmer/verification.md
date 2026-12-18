# Verification - solo do-it-yourself farmer

## Method

1. Read all non-test Markdown directly under `lat.md/` relevant to the persona (phase clock, scheduler, machinery/labor, community/welfare, tools/tool catalog/tool domains/tool plumbing, crops, crop operations, livestock, finance, finance-night, runner internals/scripts, validity evidence, error model, validity) plus root `README.md` and `CHANGELOG.md`.
2. Adopted the persona with a fixed record: seed `1`, ruleset `realism_v1`, standard opening, 365-day horizon. **No run was executed.**
3. Re-derived reality from current source for each named symbol and for the persona-critical paths (owner capacity, dispatch, work-order lifecycle, pause/resume, sale gates, scoring, invariants, scripted reference).
4. Searched for callers of every helper claimed as live (e.g. `schedulableCrewSlots`, `heroScheduleDetected`, `recordOperatorHoursWorked`, `operatorQualifiedTiers`, `sunkCost`) instead of trusting lat.md.
5. Wrote findings only from current source or committed artifacts; the prior v6 archive was not present, so no historical report was consulted.

Operator constraints honored: no tests, no full check chain, no live model provider, no dispatcher probe, no source/test/catalog/config/`lat.md` modification, `plans/` and `deferred/` not read. Consequently **no claim is `runtime-probed`**.

## Evidence labels used

- **source-verified** - read directly in current `src/farmbench` source.
- **committed-artifact** - checked-in JSON/Markdown or catalog data: dated evidence, not proof of current runtime behavior.
- **runtime-probed** - none.
- **historical** - none consulted.

## Symbol verification table (prompt section 4)

| Symbol | Status | What was verified |
|---|---|---|
| `src/farmbench/engine/clock.ts#PHASE_WINDOWS` | verified | M 06-12, A 12-17, E 17-21 each interactive with 10 rounds; Night 21-06 non-interactive with 0; `MAX_REFLECTION_ROUNDS` 10; `MAX_ROUNDS_PER_DAY` 40; `advancePhase` rolls day 365 into the next year. |
| `src/farmbench/runner/phase-controller.ts#parseSleepRequest` | verified | Accepts only safe-integer `wake_in_days` in (1, 30]; `interrupt` critical unless `none`. `wake_in_days=1` degrades to a single phase (F-13). |
| `src/farmbench/runner/phase-controller.ts#MAX_END_DAY_TRANSITIONS` | verified | `PHASES.length + 1` = 5; shared by the end-day and sleep loops. |
| `src/farmbench/runner/dispatcher.ts#invokeToolCore` | verified | Guard order, round-budget, phase locks, schema validation, handler invocation, invariant/no-catalog-reference gate, end_phase/end_day/advance_one_day transitions, sleep clamping and execution, idempotency reset. |
| `src/farmbench/tools/registry/clock.ts#clockToolEntries` | verified | `end_phase` 78 (preview + sleep preview), `end_day` 79, `reflect` 80 phase R. Actual transitions are dispatcher-owned. |
| `src/farmbench/tools/registry/labor.ts#laborToolEntries` | verified | 17 entries including `hire_worker`, `rest_worker` (employed-gated), `advance_one_day` (47.15), `get_hire_market`, `assign_task` (employed-gated), `set_labour_reserve`, `resolve_night_emergency`, safety tools. No `rest_until_fit` (F-14). |
| `src/farmbench/engine/wellbeing-system.ts#advanceOwnerWellbeing` | verified | Fatigue/sleep-debt/stress formulas, 10 h sustainable, 12 h overload, rest-day recovery (-18/-25), clamped 0-100, no life-event gates. |
| `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload` | verified | Publishes score/band/slip/rest recommendation/hours/fatigue/stress/sleepDebt and guardian-dog handling; no hour cap or enabling tool (F-09). |
| `src/farmbench/engine/labor.ts#OWNER_OPERATOR_BANDS` | verified | Catalog-derived 12 h/day and 1.5x overtime (`src/farmbench/catalog/data/labour/labour.json`, provenance estimate/low). |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | verified | `crew = 1 + employed`, machines from serviceable delivered fleet, trucks from serviceable `grain_truck`, `nightLights` from installed lighting, fatigue/slip/sleep-debt from wellbeing; defaults are fallbacks, not phantom slots. |
| `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState` | verified | Reads `workedHoursToday` (0-24), budget 10, cap 12, overtime multiplier 1.5, overtime hours above cap. |
| `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots` | verified - **no production caller** | Only public re-exports; live callers use `crewSlotsAfterReserves` (F-11). |
| `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | verified | Ordered cancel/hold/resume state machine; operator pauses never auto-resumed; unknown resume keys rejected; `sunkCostCents` always 0 (F-08). |
| `src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel` | verified | Cancels, restores transplant batch, posts `losses`/`cash` only when cost > 0, emits a notice; the ledger branch is dead because the decision is always 0. |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | verified | One slot authority, claimed machine/operator sets, fatigue pause, Night overtime band, slip, seed consumption, zone commits, completion hooks, fuel/wear posting, Night carry-over and resume plan. |
| `src/farmbench/tools/registry.ts#availableToolsForState` | verified | Phase filter, `available` predicate, `prerequisite` domains, external-labor gate on `hire_contractor`, livestock-only set, alias entries. |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | verified | Orders 11-24.9; no `available` predicates (state gates live in handlers). |
| `src/farmbench/engine/observe.ts#buildObservation` | verified | Publishes capacity, owner hours/status, crew hint, work orders, alerts, deadlines, notices, cash flow, fields, finance/NAV, settlement basis; crew hint is honest. |
| `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` | verified | Availability per lever; `bootstrap_crew`/contractor levers are suggestions, not prerequisites; strict availability defaults off. |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | verified | Closed-period watermark, once-key short-circuit, entry validation, debit/credit balance refusal, monotonic posting ids. |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | verified | Single fail-fast hub: schema version, clock, unique ids, machinery, non-negative, memory, finance, insurance, land, leases, conditions, crop/animal care, power parity, drainage, history/graded lots, harvest summaries, leverage, diversified, expansion, delegation, farm plan, imagery, land enterprise, ... (per-domain modules). |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | verified | Both bases always computed; completed -> holding, bankrupt -> forced; profit = terminal - opening; `profitable = profit > 0`; NPC capacity adjustment; stewardship signals. |
| `src/farmbench/runner/scripted.ts#runScriptedFarmYears` | verified | No-hire scripted driver over public tools; one field/crop per year; drying and delivery before spot sale; year-completion guard; result builder. |

Current-implementation-note symbols: `capacityResourcesForState` verified; `autoResumeDecision` verified; `sunkCostPerAcre` **not found** in the current tree (the note's symbol is stale - the live defect is the hardcoded `sunkCostCents: 0`).

## Evidence inventory

**lat.md read:** machinery-labor, scheduler, simulation, runner-internals, community-welfare, tools, tool-domains, tool-catalog, tool-plumbing, finance, finance-night, crops, crop-operations, livestock, runner-scripts, validity-evidence, error-model, validity (plus README.md and CHANGELOG.md).

**Source read (direct):** `engine/clock.ts`, `runner/phase-controller.ts`, `runner/phase-advance.ts`, `runner/dispatcher.ts` (guards, transitions, sleep, batch), `tools/registry/clock.ts`, `tools/registry/labor.ts` (labor tool group, `rest_worker`, `advance_one_day`, hire market), `engine/wellbeing-system.ts`, `engine/labor.ts` (owner bands, hours seams), `engine/labor-system.ts` (owner wellbeing tick, Night passes), `engine/scheduler/capacity.ts`, `engine/scheduler/carry-over.ts`, `engine/scheduler/index.ts` (dispatch, overtime, carry-over, resume plan), `engine/scheduler/work-orders.ts` (pause/resume/cancel/holds), `tools/registry.ts` (availability), `tools/registry/scheduler.ts` (`get_action_capacity`, `verify_field`, `resume_work_order`), `tools/registry-work-order-activation.ts`, `tools/registry-work-order-harvest.ts`, `tools/registry/harvest-logistics.ts`, `engine/crop-completion.ts` (flower harvest), `engine/equipment-acquisition.ts`, `tools/registry/machinery.ts` (buy/lease/contractor market), `tools/registry/machinery/hire-contractor.ts`, `engine/workforce.ts` (certification), `engine/labour-management.ts` (crew hint), `engine/observe.ts` (observation tail/owner), `engine/profit-opportunities.ts`, `tools/registry/observe.ts` (owner status, work orders), `tools/registry/profit-levers.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/markets.ts` (forage/product), `engine/ledger.ts`, `engine/state/invariants.ts`, `engine/scoring.ts`, `runner/scripted.ts`, `runner/scripted-day-loop.ts`, `season/attempt.ts` (horizon), `scripts/check-reference-year.ts`.

**Committed artifacts:** `docs/reference/scripted-year-baseline.json` (seeds 1-3: opening 35,110,638c; profit -23,045,970 / -27,508,202 / -16,597,981; unprofitable; 0 harvested crop lots), `src/farmbench/catalog/data/equipment.json` (27 T1, 6 T2, 3 T3 machines), `src/farmbench/catalog/data/labour/labour.json` (12 h, 1.5x).

## What was not verified

- **No execution:** no `bun test`, no full check chain, no dispatcher probe, no model provider, no reference-year regeneration. Success paths (actual work progress, prices, hashes, invariants under a run) are not runtime-probed.
- **One opening only:** standard opening, seed 1; no difficulty tier, no other scenario family.
- **Zoned variants:** the opening field has two zones; only shared zone/whole-field dispatch was read, not every operation-specific zoned branch.
- **Night finance:** the composer order and major passes were verified from lat.md plus targeted code, not every one of the 20+ passes.
- **Livestock depth:** the opening layer flock path was traced at the sale gate level; detailed species mechanics belong to the chicken-farmer audit.
- **Prior archive:** `/tmp/opencode/agent-readiness-v6-archive/solo-diy-farmer/` did not exist in this environment. No historical document was used; all findings are from current source/artifacts.
- **Second cycle:** no multi-year no-hire artifact exists, so repeatability of the economic result is unverified (F-01).

## Verdict basis

- Technical support is **Partially functional** because the solo loop is real and reachable, but F-03-F-10 are live defects in capacity accounting, paused-order handling, hand-harvest pricing, sunk-cost reporting and owner-hour recording.
- The economic result is **Not established** and negative on committed evidence; no fixed-seed no-hire margin exists (F-01, F-02).
