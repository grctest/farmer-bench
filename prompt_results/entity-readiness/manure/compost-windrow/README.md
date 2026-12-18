# Compost windrow — entity-readiness audit (re-run)

- **Prompt:** `prompts/plan-prompt/manure-04-compost-windrow.md`
- **Entity:** `compost windrow` (Compost windrow, `compost`) — one manure/waste valorization entity and the mass it handles.
- **Evidence frame (recorded, not executed):** seed 1, `standard` ruleset, default opening scenario, 365-day horizon (4 phases/day, 1,460 ticks).
- **Persona:** an AI agent running one full season responsible for the compost windrow: it registers a priced storage facility, builds and turns windrows, satisfies `COMPOST_TURNS_REQUIRED = 3` and `COMPOST_CURE_DAYS = 60`, hauls/returns finished mass to field soil, and checks costs, fines and observations.
- **Method:** source-first static audit. No `bun test`, no full check chain, no live model API, and **no fixed-seed dispatcher probe** (not authorized). Runtime behavior was **not re-probed**; current claims are `source-verified`, prior-audit text is `historical`. Committed artifacts are dated evidence, not proof that today's source behaves identically.

## Overall verdict

**Partially functional.**

- **Technical support:** the core loop is present and wired end to end — opt-in facility registration, Night fill from the single herd pool, windrow build/turn/cure, haul/export, and finished-compost land return through `soil-amendments.ts#applySoilAmendment` with state-derived setback/winter gates, observation and per-tick invariants. It is degraded by a deferred and double-counted turn-labour settlement, a species-profile gap that can strand a windrow, and the absence of a dated missed-turn/cure penalty.
- **Economic result: not established.** No fixed-seed 365-day run was executed. Source-derived cost bands are real (facility registration 0.4–1.2 c/kg of capacity; 24 hauls/year cap; 6.5 h of windrow labour at `COMPOST_LABOUR_CENTS_PER_HOUR` posted only at cure; a 4,200 c/acre compost amendment charge on application). Neither generic reference profitability nor one seed establishes entity profitability.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 3 | CW-01, CW-02, CW-03 |
| Low | 3 | CW-04, CW-05, CW-06 |

Top findings: **CW-01** (turn labour unpaid until cure, never paid if uncured, double-counted with the owner-hour gate), **CW-02** (sheep/guardian-dog feedstock windrows are `UNSUPPORTED` and can never be applied), **CW-03** (no dated, non-destructive penalty for a missed turn/cure deadline).

## Stage verdicts

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and registration | Partial | [stage-01-identity-registration.md](stage-01-identity-registration.md) |
| 2 | Daily generation and storage dynamics | Source-functional (runtime not re-probed) | [stage-02-daily-generation-storage.md](stage-02-daily-generation-storage.md) |
| 3 | Hauling, composting and land return | Source-functional (CW-02 caveat) | [stage-03-hauling-composting-land-return.md](stage-03-hauling-composting-land-return.md) |
| 4 | Compliance and deadlines | Partial | [stage-04-compliance-deadlines.md](stage-04-compliance-deadlines.md) |
| 5 | Application gates and setbacks | Source-functional | [stage-05-application-gates-setbacks.md](stage-05-application-gates-setbacks.md) |
| 6 | Live path versus advisory | Partial | [stage-06-live-path-vs-advisory.md](stage-06-live-path-vs-advisory.md) |
| 7 | Observation and alerts | Partial | [stage-07-observation-alerts.md](stage-07-observation-alerts.md) |
| 8 | Failure modes and recovery | Source-functional | [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md) |
| 9 | Profit, invariants and repeatability | Not verifiable | [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive/negative regressions, and "Resolved since prior audit".
- [verification.md](verification.md) — method, files inspected, evidence labels and limits.
