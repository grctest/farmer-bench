# The paid-information-portfolio farmer — agent-readiness audit

**Persona:** an AI agent plays one full 365-day season through the public tool registry.
It buys sensors and prepaid subscriptions with real cash, binds hardware to fields or
sources, submits and scores weather/price forecasts, runs on-farm strip trials, and
tries to turn the tightened view into better marketing and agronomy decisions that
post once and reconcile with NAV.

**Audit header (used in every evidence matrix):**

| Coordinate | Value |
| --- | --- |
| Seed | `farmer-bench-110-audit` (declared fixed seed; **no run was executed** in this source-only audit) |
| Ruleset | `realism_v1` — the sole ruleset (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` / `CANONICAL_OPENING_ID`: one starting lease, standard fleet, 10,000,000¢ opening cash (`src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS`, `#buildStartingState`), no purchased information assets |
| Horizon | 365 days / 1,460 ticks, 4 phases per day |
| Difficulty / observability | `standard` / `full` (defaults; not varied here) |
| Evidence mode | source-verified; committed artifacts labelled; **runtime behavior not re-probed** (no fixed-seed dispatcher probe authorized) |

**Overall verdict: Partially functional.**

- **Technical support:** largely functional. Every portfolio tool is provider-visible,
  reachable from the standard opening, catalog-priced, state-bound, and posts a ledger
  expense. Fidelity multipliers actually tighten observations and forecasts, strip-trial
  CIs are computed and nightly-settled, and information costs survive the tick boundary
  and reconcile into NAV.
- **Economic result:** **not established.** No run of this persona was executed. A
  committed scripted-year artifact (`docs/reference/scripted-year-baseline.json`) is
  dated evidence for a generic driver, not proof that this narrow portfolio strategy
  is profitable. The one place where an information edge could become a settled
  decision — the advice-led sale rail — is a generic ±1% price adjustment, not a
  portfolio/VOI-driven sale-timing or input decision (F110-01). Strip trials can also
  be duplicated (INF-02).
- **Finding counts:** 0 Critical, 1 High, 0 Medium, 1 Low.

## Evidence classes

| Label | Meaning in this audit |
| --- | --- |
| **source-verified** | Re-derived from current source in this checkout. |
| **committed-artifact** | A checked-in artifact records a value; dated evidence, not proof of today's runtime. |
| **runtime-probed** | A public-dispatcher run reproduced the behavior. **None in this audit.** |
| **historical** | Prior audit notes or CHANGELOG entries; leads only, never status. |

## Stage documents

| Stage | Document | Stage verdict |
| --- | --- | --- |
| 1. Portfolio purchase | [`01-portfolio-purchase.md`](01-portfolio-purchase.md) | Functional (source-verified) |
| 2. Fidelity | [`02-fidelity.md`](02-fidelity.md) | Functional for observation tightening; no settled input decision (F110-01) |
| 3. Forecast skill | [`03-forecast-skill.md`](03-forecast-skill.md) | Functional as a score/readout; read-only (F110-01 context) |
| 4. Trial inference | [`04-trial-inference.md`](04-trial-inference.md) | Partially functional (INF-02; decision not consumed — F110-01) |
| 5. Settlement | [`05-settlement.md`](05-settlement.md) | Partially functional (F110-01) |

Supporting documents:

- [`findings-and-fixes.md`](findings-and-fixes.md) — every finding ranked, with an exact
  file/symbol fix and a positive and negative regression scenario.
- [`verification.md`](verification.md) — what was verified, how, what was not, including
  the "Resolved since prior audit" subsection and what an authorized probe would need.

## Findings at a glance

| ID | Severity | Stage | Summary |
| --- | --- | --- | --- |
| F110-01 / INF-01 | **High** | 2, 4, 5 | Purchased fidelity tightens observations only; no handler turns the portfolio into a state-priced sale-timing or input decision. The VOI readout is descriptive-only and the strip-trial variety recommendation has no planted consumer. |
| INF-02 | Low | 4 | Identical strip trials can be started repeatedly; no active-design duplicate guard exists. |
