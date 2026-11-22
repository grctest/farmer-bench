# Agent readiness review (v3) — the seasonal-hiring farmer

This folder audits whether an AI agent can run **one narrow strategy end-to-end**: a peak-season staff manager whose edge is timing the labour market — hiring into depth, riding onboarding ramps, protecting morale, covering after-hours emergencies, and settling payroll inside deadlines — through FarmBench's public tool surface over a full 365-day season. It compares the intent in the non-test `lat.md/` knowledge graph and the root `README.md` against the **current** shipped code and verifies key claims with fixed-seed (`1`) dispatcher probes. No live model provider was invoked.

This is a genuine re-analysis derived from current code and seed-1 probes. This scenario has no v1/v2 folder; the sibling `agent-readiness-v3/crew-development-farmer/` and `agent-readiness-v3/large-crew-multi-foreman-farmer/` audits were read for cross-cutting context only. Every finding below was re-derived from current source; no line numbers were inherited from prior audits.

## Scope

- **In scope:** the four-phase/365-day clock; hire-market depth, surge multipliers and candidate skill; onboarding ramps; morale bands and resignation risk; payroll deadline, late-penalty math, workers-comp premiums and claims; the tick-level labour reserve and after-hours emergencies; crew capacity as the work-order constraint; NAV/profit result.
- **Out of scope:** skill training, specialty assignment, safety-exposure management and production planning except where a hiring decision directly changes them; the farmer's home life and succession; model-provider evaluation.

## Method

1. Read every non-test `lat.md/*.md` file plus the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, `lat.md/environmental-systems.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/agent-readiness.md` and `lat.md/simulation.md`. Semantic `lat search` is unavailable without an LLM key in this environment, so direct reads were used.
2. Adopted an agent's perspective: fresh `createRun({ seed: '1' })`, `createSession`, and tool calls via `invokeTool`, advancing three interactive phases plus reflection/`end_day` per day.
3. Traced all seven stages for exposed / reachable / functional (real state mutation and settlement), verifying handlers, engine systems, Night passes, registry assembly, dispatcher guards, schemas, invariants and observation.
4. Probed: hire-market pools for `normal`/`planting`/`harvest`; candidate-skill vs onboarding binding; explicit low-skill hire tracked over 20 days; `get_action_capacity` before/after hire; labour reserve + covered emergency ledger posting; wage accrual vs `get_upcoming_obligations` and `Observation.cashFlow`; `pay_payroll` premium/claim settlement; and a full 365-day staffed NAV run.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`. All source was read from `/workspace/farmer-bench/src`; the local `/workspace` mount returned intermittent EIO to Bun/Node, so probes were executed against a byte-identical sequential copy on a stable filesystem.

## Bottom line (fresh)

The seasonal-hiring tech tree is **mechanically wired and settles real state for most actions, but its central promise — that *timing* the labour market is the edge — is only partly delivered, and the payroll deadline the persona must respect is invisible to the agent at the moment it matters.** What works now: `get_hire_market` exposes a seeded weekly pool with distinct off-peak/peak sizes and skill/reliability/wage (seed-1 probe: 12 candidates off-peak, 9 planting, 7 harvest, skill 0.95 at index 0); `hire_worker` binds candidate skill, charges a real $50 hiring cost plus peak surge, and exposes the ramp; `assign_task` mutates pay/fatigue/morale and applies onboarding surcharge and work-quality grade; `set_labour_reserve` + `resolve_night_emergency` post a real overtime ledger line and draw down the bond; `pay_payroll` posts wages plus a 6% comp premium and injury claims post to insurance/cash on the Night pass; one hire doubles crew hours.

What breaks or degrades NOW: **market phase is a caller-supplied string, never derived from the calendar day**, so "hiring ahead of peaks" only works if the agent guesses the magic `seasonPhase` argument (`SH-1`, High). The **onboarding ramp is skill-gated and never elapses with days** — market hires at skill ≥ 0.8 skip it entirely and sub-0.8 hires stay slowed indefinitely (this persona does not train) (`SH-2`, High). The **unpaid wage bill disappears from `get_upcoming_obligations` and `Observation.cashFlow` the moment it becomes overdue**, so the compounding payroll deadline is unobservable exactly when the agent must act (`SH-3`, High). Resignation risk is a readout that does not drive the quit roll (`SH-4`, Medium, still-open cross-cutting), one hire does not raise schedulable work-order slots (`SH-5`, Medium), and a staffed 365-day seed-1 year lost ~$91k NAV with cash at zero and wages unpaid (`SH-9`, still-open).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| SH-1 | High | NEW | Hire-market `seasonPhase` is caller-supplied, not calendar-derived; surge/depth is opt-in via a magic string. |
| SH-2 | High | NEW | Onboarding ramp is gated by `skill < 0.8` and never elapses with days; market hires can skip it. |
| SH-3 | High | NEW | Overdue wages are filtered out of the payable wall and `Observation.cashFlow`. |
| SH-4 | Medium | still-open | Night quit roll uses fixed probability; reported `resignationRisk` and pay lateness do not drive attrition (cf. large-crew CF-5). |
| SH-5 | Medium | NEW | One hired hand does not raise `schedulableCrew`; the overhead reserve eats the single added slot. |
| SH-6 | Medium | NEW | `get_worker_performance` needs an explicit `workerId`; no consolidated per-worker pay/deadline readout. |
| SH-7 | Low | NEW | Comp premium is quoted on the partial pay-run amount and gated by "any covered hand", not per covered head. |
| SH-8 | Info | NEW | Night emergencies are generated only by an explicit agent tool call; no automatic nightly hazard. |
| SH-9 | Info | still-open | No profitable fixed-seed staffed 365-day result; whole-farm economics uncalibrated (cf. large-crew CF-11). |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — hire market, crew roster, fatigue/pay state, depth and gaps |
| [stage-2-market-timing.md](stage-2-market-timing.md) | Market timing — pool size, surge multipliers, candidate skill vs peak needs |
| [stage-3-onboarding.md](stage-3-onboarding.md) | Onboarding — ramp days before new hands reach full productivity |
| [stage-4-morale-and-retention.md](stage-4-morale-and-retention.md) | Morale and retention — morale bands, resignation risk, labour-supply effects |
| [stage-5-payroll.md](stage-5-payroll.md) | Payroll — deadline, penalty math, workers-comp premiums and claims |
| [stage-6-emergencies.md](stage-6-emergencies.md) | Emergencies — after-hours coverage, urgency premiums, labour reserves |
| [stage-7-profit.md](stage-7-profit.md) | Profit — 365-day NAV, capacity/quality/payoff vs cosmetic timing |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact file/symbol-level fixes |

## Severity legend

- **Critical** — a documented core action is unusable or crashes the run (none found in this narrow scope).
- **High** — a load-bearing mechanic for this strategy is missing or inert, so the strategy cannot work as designed.
- **Medium** — a competent agent can still proceed, but the loop is degraded, unobservable, or misleading.
- **Low / Info** — robustness, cohesion, documentation, calibration or evidence caveats.
