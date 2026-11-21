# Solo DIY farmer — agentic readiness audit (v2 re-analysis)

## Scope and persona

This audit tests one narrow strategy: an AI agent that runs the entire 365-day farm alone. It never calls `hire_worker`, `assign_task`, `delegate_work_order`, or `hire_contractor`; the owner (`W-owner`) is the entire crew. The question is whether the phase clock, owner work capacity, and single-crew scheduler support a profitable no-hire year end-to-end through the public tool surface. Household draw/illness narrative/retirement/succession and foreman tech trees are out of scope; owner fatigue and injury are in scope only as tool-availability and capacity constraints.

## Method

1. Read all non-test `lat.md/*.md` docs plus the root `README.md`, with priority on `machinery-labor`, `scheduler`, `simulation`, `community-welfare`, `tools`, `tool-domains`, `tool-catalog`, `crops`, `livestock`, and `crop-operations`.
2. Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` to learn the seven passes of fixes, then verified every claim against the **current** source (v1 line numbers were not trusted).
3. Adopted the persona and ran fixed-seed (`seed: '1'`) dispatcher probes through `createRun` → `createSession` → `invokeTool` (no live model provider): capacity/orientation, round-budget auto-close, reflection/exit, and work-order/frost gating. Ran `farmbench run --driver scripted_farm_year --seed 1` for the shipped no-hire reference.
4. Re-derived every v1 finding; each is now marked FIXED (with current source evidence) or still-open. New findings are listed as N-series.

Evidence used: `/tmp/opencode/probe-solo-diy-farmer.ts`, `/tmp/opencode/probe-solo-wo.ts`, and the shipped scripted-year run. No `hire_worker`/`assign_task`/`delegate_work_order`/`hire_contractor` call was made in any probe.

## Bottom line (fresh)

**What works now.** The no-hire loop is reachable and functional: every production/chore/market/clock tool accepts `W-owner`, and the employed-worker availability predicates are confined to the eight delegation/labor tools that a solo agent does not need (`src/farmbench/tools/registry/delegation.ts:33,63,137,164,195,222,250`, `src/farmbench/tools/registry/labor.ts:623`). Since v1, several structural blockers are genuinely FIXED: all owner-only night domain passes now run (`src/farmbench/engine/labor-system.ts#runNightDomainPasses:535`, called on both paths at 595 and 927); work-order recovery alerts name `repair_machine` + `activate_work_order` (`src/farmbench/engine/observe.ts:654-659`); capacity is derived from state and crop work binds a machine/operator or queues instead of charging seed for a phantom order (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:49`, `src/farmbench/tools/registry-work-orders.ts:1445`), with repair auto-resuming breakdown pauses (`src/farmbench/engine/scheduler/index.ts:795-854`); provider prompts now carry the load-bearing activation/reflection/round guidance (`src/farmbench/providers/prompt.ts:91-95,100-119,213-221`); and observations publish four rich opportunities plus deadlines (`src/farmbench/engine/observe.ts:841-848`). Husbandry fees post from the fresh ledger (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:395,577,738,801`).

**What breaks now.** The strategy is still **not robust to injury** and **not profitable**. A capability-blocked owner is offered only `assign_task`/`delegate_work_order`/`hire_worker`, all unusable for this persona (`src/farmbench/runner/dispatcher.ts:848-867`); hazardous field work still never records exposure (`resolveOwnerExposure` is called only from `src/farmbench/tools/registry/labor.ts:837` and `src/farmbench/tools/registry/operations.ts:517`); the convalescent capacity multiplier remains display-only (`src/farmbench/engine/wellbeing-system.ts:386-396,460`); a 21-day paused-order cancel still destroys the order book during recovery (`src/farmbench/engine/scheduler/index.ts:961-967`); and an owner injured mid-order keeps progressing (`src/farmbench/engine/scheduler/index.ts:330-446`). The phase round budget still silently auto-closes on a successful call (verified in probe; `src/farmbench/runner/dispatcher.ts:528-587,669`). The shipped scripted driver still books **zero** crop revenue (probe/section 4), and the reference-year baseline is unprofitable on all three seeds with no profitability floor (`docs/reference/scripted-year-baseline.json`, `scripts/check-reference-year.ts:40-49`).

Probe-observed seed-1 facts: `get_action_capacity` reports `effectiveCrew: 2` / `crewHours: 12` for a one-person farm; the 5th morning call returns `OK` with `phaseClosed.reason === 'round_budget_exhausted'` and the clock already in afternoon; a refreshed observation shows `crewHired: 0`, `crewHint: "crew: 0 hired — call hire_worker before delegating work"`, and 4 opportunities; `end_day` on a quiet morning advances an extra day; the shipped scripted run reports `soldCropLots: 0`, `rejectedCropLots: 1`, `cropSaleRevenueCents: 0`, profit `-5,549,834¢`.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | — | FIXED | All owner-only night domain passes run via `runNightDomainPasses` (greenhouse, hatchery, forage, value-added, etc.). |
| F2 | — | FIXED | Work-order recovery alerts name `repair_machine` then `activate_work_order`. |
| F3 | — | FIXED | Capacity from state, crop work binds/queues, repair auto-resumes breakdown pauses. |
| F4 | — | FIXED | Provider prompt guidance, tool arg cheat-sheet, schema fallbacks, transcript caps. |
| F5 | — | FIXED | Observation publishes up to 4 opportunities with id/tool/label/requires + 60-day deadlines. |
| F6 | — | FIXED | Husbandry fee cash/ledger postings; notice dedup; caller-trusted money exploits; invariant crashes. |
| F7 | — | FIXED | Premiums reach cash; `sell_product` crop redirect; per-product units. |
| S1 | Critical | still-open | Injured solo owner has no usable fallback (`dispatcher.ts:848-867`). |
| S2 | High | still-open | Hazardous field/livestock work never records owner exposure (`owner-exposure.ts` callers). |
| S3 | High | still-open | `ownerCapacityMultiplier` is display-only; active work runs at nameplate rate. |
| S4 | Medium | still-open | `effectiveCrew: 2` readout for solo; owner daily hours never enforced at activation. |
| S5 | High | still-open | Round budget silently auto-closes the phase on a successful call (`dispatcher.ts:528-587`). |
| S6 | High | still-open | 21-day stale-pause cancel ignores owner injury; `autoResumeDecision` unwired to night scheduler. |
| S7 | High | still-open | Active orders never re-check operator qualification when injury rolls mid-order. |
| S8 | Medium | still-open | `crewHint` nudges a no-hire agent to hire; no owner-capacity line in observation. |
| S9 | Medium | still-open | Rejected crop sales carry no `enablingTool`/`reasons`. |
| S10 | Critical | still-open | Shipped driver books zero crop revenue; docs/implementation-status claim otherwise. |
| S11 | Critical | still-open | No fixed-seed no-hire year is profitable; no profit floor enforced. |
| S12 | Low | still-open | External-labor boundary (`hire_worker`/`hire_contractor`) cannot be enforced by harness. |
| N1 | Medium | NEW | Reflection rounds charged on rejected calls; reading status can auto-close reflection and lock out `reflect`. |
| N2 | Low | NEW | `end_day` on a quiet morning advances a second full day (`phase-controller.ts:83-100`). |

## Document map

1. [stage-1-orientation.md](stage-1-orientation.md) — `buildObservation`, payable wall, opportunities, `crewHint`, owner/readiness views.
2. [stage-2-acquisition.md](stage-2-acquisition.md) — inputs, machinery, contractor/hire boundary, availability predicates.
3. [stage-3-work-orders-and-labor.md](stage-3-work-orders-and-labor.md) — work orders, `W-owner`, qualification, capacity, round budgets, reflection.
4. [stage-4-daily-life.md](stage-4-daily-life.md) — fatigue, slip, exposure, injury, `blockedCapabilities`, `ownerStatusPayload`.
5. [stage-5-rest-and-resume.md](stage-5-rest-and-resume.md) — `end_day`, sleep, night settlement, carry-over and auto-cancel.
6. [stage-6-production-and-sale.md](stage-6-production-and-sale.md) — crop/egg production, elevator rejection, cash settlement.
7. [stage-7-profit.md](stage-7-profit.md) — fixed-seed NAV outcome and economics diagnosis.
8. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, v1 statuses, and exact file/symbol fixes.

## Severity legend

- **Critical** — blocks the persona's end-to-end goal or produces a misleading benchmark result (no fallback for blocked owner; zero crop revenue in shipped driver; structurally unprofitable year).
- **High** — real state/behavior defect that a diligent solo agent will hit (silent round truncation, injury not wired to exposure/progress, order book destroyed during recovery).
- **Medium** — misleading readout or missing guidance that degrades planning but does not hard-block (crew hint, capacity readout, doc drift, rejected-sale actionability).
- **Low** — boundary or ergonomics issue requiring policy/data rather than a behavior fix (external-labor flag, `end_day` skip-day).
