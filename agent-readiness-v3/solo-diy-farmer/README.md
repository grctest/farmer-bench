# Solo DIY farmer — agentic readiness audit (v3 re-analysis)

## Scope and persona

This audit tests one narrow strategy: an AI agent that runs the entire 365-day farm alone. It never calls `hire_worker`, `assign_task`, `delegate_work_order`, or `hire_contractor`; the owner (`W-owner`) is the entire crew. The question is whether the phase clock, owner work capacity, and single-crew scheduler support a profitable no-hire year end-to-end through the public tool surface. Household draw/illness narrative/retirement/succession and foreman tech trees are out of scope; owner fatigue and injury are in scope only as tool-availability and capacity constraints.

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md` in full (priority: `machinery-labor`, `scheduler`, `simulation`, `community-welfare`, `tools`, `tool-domains`, `tool-catalog`, `crops`, `livestock`, `crop-operations`), excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, and `deferred/`.
2. Read the v1 (`agent-readiness/solo-diy-farmer/`) and v2 (`agent-readiness-v2/solo-diy-farmer/`) audits for reference only; no line number or conclusion was trusted without re-deriving it from current source.
3. Adopted the persona and ran fixed-seed (`seed: '1'`) dispatcher probes through `createRun` → `createSession` → `invokeTool` (no live model provider). Probes: `/tmp/opencode/probe-solo-diy-farmer-v3.ts` (orientation/capacity, round budget, `end_day`/`advance_one_day`, injured and convalescent owner, external-labor flag) and `/tmp/opencode/probe-solo-diy-farmer-v3b.ts` (input order, `plant_field` with `W-owner`, frost gate). Also re-ran `farmbench run --driver scripted_farm_year --seed 1`.
4. Traced all seven stages of prompt section 3: exposed / reachable / functional (real state mutation and settlement). Verified source symbols named in prompt section 4 and recorded each v1/v2 finding as FIXED, still-open, or NEW.

## Fresh bottom line (current source + seed-1 probes)

**What works now.** The no-hire loop is reachable and functional end to end: `order_input` posts a real purchase order with a due day, `plant_field` binds `W-owner` and a machine into an active work order (`WO-001` in the probe), impartial frost/soil gates fire without hired hands (`FROST_RISK` with `requiresOverride: true`), harvest/dry/haul/sell settle into cash, and all clock/observation/chore tools accept `W-owner`. Since v2, the structural blockers are genuinely fixed: a capability-blocked owner gets owner-only alternatives plus a working `rest_until_fit` tool (`src/farmbench/runner/dispatcher.ts:1024-1063`, `:1263-1294`; `src/farmbench/tools/registry/labor.ts:441-461`); hazardous field/livestock work records exposure through a single dispatcher choke (`dispatcher.ts:154-190,1368-1378`); the convalescent capacity multiplier reaches scheduling and capacity (probe: `crewHours` 6 → 3.42); solo crew is reported as 1, not 2; the 21-day stale-pause cancel exempts owner-injury pauses; active orders re-check operator qualification; `crewHint` now says a solo run is viable; rejected crop sales name `manage_storage`/`dry_batch`; the shipped scripted driver dries, retries, and hauls (probe: `soldCropLots: 1`, `rejectedCropLots: 0`, `cropSaleRevenueCents: 439926`); and a `runConfig.allowExternalLabor` flag can disable all hire/delegate tools.

**What still breaks.** The strategy is still **not profitable**: the regenerated reference baseline is 0/3 profitable (seed 1 profit `-5,634,594¢`), and `scripts/check-reference-year.ts` enforces no profitability floor. This needs external economic data / a product decision, not a local code fix. A few advisory residuals remain (listed as NEW below): a convalescent owner with a lingering capability block is advertised `rest_until_fit` even though that tool is gated on full unavailability, the daily-owner-hours helper is defined but unwired, and the tool-level observation carries no round-budget field. None of these blocks the loop.

**Probe-observed seed-1 facts (fresh):** `get_action_capacity` reports `effectiveCrew: 1`, `crewHours: 6`, `machines: 10`, `availableCrewHours: 5.66`; observation reports `crewHired: 0`, `crewHint: "crew: 0 hired; a solo run is viable — hire_worker and delegation are optional"`, `allowExternalLabor: true`, 4 opportunities, no `owner` view on a healthy farm; envelopes expose `roundsUsed`/`roundsLeft`/`phaseClosing` and a `ROUND_BUDGET_LOW` advisory on the 4th morning call; the 5th call auto-closes the phase with `phaseClosed.reason = "round_budget_exhausted"`; `end_day` on a quiet morning returns `NOT_IN_REFLECTION` with a `skippedDay` preview, and `advance_one_day` advances exactly one day; an injected severity-2 injury blocked `harvest_field` with owner-only alternatives and `rest_until_fit` advanced 21 nights to `recovering`/`capacityMultiplier: 0.5`.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| S1 | Critical | FIXED | Injured owner now gets owner-only alternatives and a working `rest_until_fit` escape. |
| S2 | High | FIXED | Hazardous field/livestock calls record owner exposure through a single dispatcher choke. |
| S3 | High | FIXED | `ownerCapacityMultiplier` reaches scheduler progress and phase capacity. |
| S4 | Medium | FIXED | Solo capacity reports 1 crew (was 2); residual NEW-2 for unwired owner hours. |
| S5 | High | FIXED | Round budget now advises `roundsLeft` before auto-close; residual NEW-3 for observation. |
| S6 | High | FIXED | Owner-injury pauses exempt the 21-day cancel and reset their clock; `autoResumeDecision` is wired. |
| S7 | High | FIXED | Active orders re-check qualification and pause with `paused_owner_injury`. |
| S8 | Medium | FIXED | `crewHint` is strategy-aware and solo-viable; residual owner-view hire wording. |
| S9 | Medium | FIXED | Crop-sale rejections name `manage_storage`/`dry_batch` and target moisture. |
| S10 | Critical | FIXED | Shipped driver dries/retries/hauls: 1 sold crop lot, 0 rejected, 439,926¢ crop revenue. |
| S11 | Critical | still-open | No fixed-seed no-hire year is profitable; no profit floor; needs external calibration. |
| S12 | Low | still-open | `lat.md/validity-evidence.md` still contradicts itself on reference-year profitability. |
| S13 | Low | FIXED | `allowExternalLabor` run-config flag gates hire/delegate tools; residual NEW-5. |
| N1 | Medium | FIXED | Rejected read-only reflection calls no longer consume the reflection round budget. |
| N2 | Low | FIXED | `end_day` outside reflection is rejected; `advance_one_day` is the explicit day step. |
| NEW-1 | Low | NEW | Convalescent owner with lingering block is offered `rest_until_fit` while that tool is unavailable. |
| NEW-2 | Low | NEW | `ownerHoursForState` is defined but has no callers; owner daily hours not surfaced/enforced. |
| NEW-3 | Low | NEW | Tool-level `get_observation` carries no `rounds` field although the option exists. |
| NEW-4 | Low | NEW | Gated hire tools return `PHASE_NOT_ALLOWED`, not a strategy-specific code. |

## Document map

1. [stage-1-orientation.md](stage-1-orientation.md) — `buildObservation`, payable wall, opportunities, `crewHint`, owner/readiness views.
2. [stage-2-acquisition.md](stage-2-acquisition.md) — inputs, machinery, contractor/hire boundary, availability predicates.
3. [stage-3-work-orders-and-labor.md](stage-3-work-orders-and-labor.md) — work orders, `W-owner`, qualification, capacity, round budgets, reflection.
4. [stage-4-daily-life.md](stage-4-daily-life.md) — fatigue, slip, exposure, injury, `blockedCapabilities`, `ownerStatusPayload`.
5. [stage-5-rest-and-resume.md](stage-5-rest-and-resume.md) — `end_day`/`advance_one_day`, sleep, night settlement, carry-over and auto-cancel.
6. [stage-6-production-and-sale.md](stage-6-production-and-sale.md) — crop/egg production, elevator rejection, cash settlement.
7. [stage-7-profit.md](stage-7-profit.md) — fixed-seed NAV outcome and economics diagnosis.
8. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings, v1/v2 statuses, exact file/symbol fixes.

## Severity legend

- **Critical** — blocks the persona's end-to-end goal or produces a misleading benchmark result.
- **High** — real state/behavior defect a diligent solo agent will hit (silent truncation, injury not wired to exposure/progress, order book destroyed during recovery).
- **Medium** — misleading readout or missing guidance that degrades planning but does not hard-block.
- **Low** — strategy-boundary, ergonomics, or documentation residual requiring a small code/doc change, external data, or a product decision.

Status values: **FIXED** = current source (and, where applicable, a seed-1 probe) confirms the v1/v2 defect is gone; **still-open** = current source still contains the defect; **NEW** = surfaced by this v3 re-analysis.
