# Agent-readiness audit — The seasonal-hiring farmer

**Overall verdict: Partially functional.** The narrow "peak-season staff manager" tech tree is live end-to-end through the public tool surface in current source: hire → onboard ramp → morale/retention → payroll → night emergency → NAV settlement all have real handlers, engine mutations, Night callers, ledger postings and observations, and the two previously resolved defects (Night emergency resolver, ramp readout) are confirmed resolved. But several advertised market-timing controls are caller-authored rather than state-derived: a no-index hire accepts caller reliability/no-show, a bare hire bypasses the seeded skill ceiling and its ramp, and `seasonPhase` can be chosen by the caller to price a crunch hire off-peak. These are exactly the levers this persona is supposed to use honestly, so the loop is functional but not trustworthy.

**Technical support:** supported with material defects (details below).
**Economic viability:** **Not verifiable** from source alone. No fixed-seed 365-day seasonal-hiring reference run exists; the only committed baseline is a no-crew scripted run that is unprofitable on every recorded seed. No runtime season was re-probed.

## Evidence basis (recorded before findings)

| Item | Value | Source / label |
|---|---|---|
| Fixed seed | `1` (operator's example probe seed; **not executed**) | prompt §2; `src/farmbench/runner/scripted.ts#scriptedRun` default seed `'1'` — source-verified |
| Ruleset | default `rulesetId: 'realism_v1'`, difficulty `configId/standard`; committed baseline labelled `ruleset: standard` | `src/farmbench/engine/run-config.ts:207,233`; `src/farmbench/engine/scenario.ts:769`; `docs/reference/scripted-year-baseline.json` — source-verified + committed-artifact |
| Opening scenario/state | `farm-year-1y` baseline opening from `src/farmbench/engine/scenario.ts#buildStartingState`: no `state.labour` (owner-only), no `runConfig` → `externalLaborAllowed` true, opening cash 10,000,000c, operating line 5,000,000c, `crewHint → hire_worker` | `scenario.ts:82-83,767-784`; `labour-management.ts#externalLaborAllowed:148`; `observe.ts#crewStrategyHint:4379` — source-verified |
| Active domains | derived at runtime by `src/farmbench/engine/active-domains.ts#activeDomains`; the named labour tools carry no domain prerequisite, `hire_worker` gated by `externalLaborAllowed` | `tools/registry.ts#availableToolsForState:1054`; `registry/labor.ts:318` — source-verified |
| Horizon | 365 crop-year days / 4 phases / 1,460 ticks; phase clock M/A/E (+ Night, Reflection) | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR, #TICKS_PER_CROP_YEAR`; `lat.md/simulation.md` — source-verified |
| Runtime probe | **Not re-probed.** No `bun test`, check chain, dispatcher probe, model provider or simulator run was executed (operator constraint; no fixed-seed dispatcher authorization). All findings are source-derived or read from committed artifacts. | operator constraint |

Claim labels used below: **source-verified** (derived from current source), **committed-artifact** (dated committed JSON/provider schema, not proof of today's runtime), **runtime-probed** (none in this audit), **historical** (prior-report lead only). Source-derived arithmetic can prove an exploit path exists in code; it cannot prove a dispatcher run succeeded.

## Stage documents (one per prompt §3 stage)

1. [01-orientation.md](01-orientation.md) — `get_hire_market`, `get_observation`, `get_worker_performance`, `get_action_capacity`, `get_upcoming_obligations`.
2. [02-market-timing.md](02-market-timing.md) — `hire_worker action=hire`: pool/selection, surge, cost, aliases, guards, caller-trust.
3. [03-onboarding.md](03-onboarding.md) — `onboardingRampDaysRemaining`/`rampDaysRemaining` into planning, capacity and observation.
4. [04-morale-retention.md](04-morale-retention.md) — fatigue, hours, pay lateness, housing, injury, `moraleBand`, `resignationRisk`, Night quit rolls, `set_worker_schedule`.
5. [05-payroll.md](05-payroll.md) — `pay_payroll`, 7-day deadline, wages vs comp premium, partial pay, Night ageing, penalty, reconciliation.
6. [06-emergencies.md](06-emergencies.md) — `set_labour_reserve`, `resolve_night_emergency`, Night resolver caller, bond, caller wage/hours, reassignment.
7. [07-profit.md](07-profit.md) — thin vs timely crews into cash/dual-basis NAV, second cycle, year boundary, invariants, terminal settlement.

Each stage carries the gate table (Exposed / Reachable / Executed / Effective / Observable and recoverable / Settled and durable / Repeatable and economical), the full trace (registration & availability predicate → handler → engine mutation → scheduler/Night caller → persisted state & invariants → observation/alert → ledger/NAV settlement → exact source symbols), and an evidence matrix. Non-applicable gates are marked N/A with a reason.

## Findings summary

See [findings-and-fixes.md](findings-and-fixes.md). Counts: **0 Critical, 4 High, 4 Medium, 3 Low**.

Top findings:

- **SH-01 (High, = prompt H-02, still open)** — a hire with no market candidate `index` still accepts caller-authored reliability and no-show inside the published bands; the reliability score sets the hiring-cost band and the stored no-show drives seeded attendance (`tools/registry/labor.ts:518-569`; `engine/task-assignments.ts:432-438`).
- **SH-02 (High)** — a bare `hire_worker` (no `skill`, no `index`) yields skill `1.0`, bypassing the seeded market skill ceiling and the 14-day onboarding ramp (`tools/registry/labor.ts:400-424`).
- **SH-03 (High)** — caller-chosen `seasonPhase` prices a hire (pool size, surge, cost, wage ask) while being echoed as ignored, and `get_hire_market` does the same (`tools/registry/labor.ts:360-380,587-591,902-933`). A peak-season manager can select off-peak pricing during a crunch.
- **SH-04 (High)** — `resolve_night_emergency` accepts caller `wageCentsPerHour` and `hoursNeeded`; a 1c wage with a tiny hours value rounds the covered draw to 0c, so any emergency can be "covered" at no cash cost (`tools/registry/labor.ts:1608-1624`; `engine/labour-management.ts:267-320`).

## Resolved since prior audit

The prompt's "Current implementation notes (post-remediation)" and the sibling `crew-development-farmer` / `large-crew-multi-foreman-farmer` reports were treated as **historical leads only**; every status below was re-derived from current source. See the dedicated "Resolved since prior audit" subsection in [findings-and-fixes.md](findings-and-fixes.md).

| Prior ID | Status | Current-source confirmation |
|---|---|---|
| **H-01** — Night emergency had no live resolver caller | **RESOLVED — not re-reported** | `engine/labor-system.ts#resolvePersistedNightEmergencies:464-517` calls `resolveNightEmergency` at Night for `burst_pipe` and `cooler_failure`, deduped by notice id; invoked by `runNightDomainPasses:557`, which runs on both hired-crew (`:1174`) and owner-only (`:628`) paths. |
| **H-03** — ramp was a constant readout with no completion path | **RESOLVED — not re-reported** | `onboardingRampDaysRemaining` (`engine/labour-ramp.ts:68-78`) is published as `rampDaysRemaining` by `hire_worker` (`registry/labor.ts:743-747`), consumed by chore planning (`task-assignments.ts:1037-1042,1117`), observation (`observe-alerts.ts:4350`), and capacity (`scheduler/capacity.ts:356`). |
| **H-02** — no-index hire caller reliability/no-show | **STILL OPEN** | Reported as **SH-01** at its current owner (`registry/labor.ts:518-569`), with the live consumer at `task-assignments.ts#noShowProbFor:432-438`. |

Named prior reports in the target folder did not exist at audit start (the folder was created by this run); no prior seasonal-hiring report text was consulted as evidence.

## Verification

See [verification.md](verification.md) for what was checked, how, the claim labels, and what remains unverifiable without a runtime probe.
