# The paid-information-portfolio farmer — audit report

Audit of FarmBench agentic readiness for the narrow production strategy in
`prompts/scenario-prompts/110-paid-information-portfolio-farmer.md`: the agent
buys sensors and subscriptions, submits forecasts and runs strip trials to turn
information into better marketing and agronomy decisions.

**Audit header (recorded, not executed):**

| Input | Value |
| --- | --- |
| Seed | `farmer-bench-110-audit` (declared; no dispatcher probe run) |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`), opening cash `10_000_000`c ($100,000) at `src/farmbench/engine/scenario.ts:80` |
| Horizon | 365 days / 1,460 ticks (4 phases per day, `src/farmbench/engine/clock.ts:8,90`) |
| Evidence | **source-verified** only; no runtime probe, no tests or live model provider run |

## Overall verdict

**Partial agentic readiness — not a closed economic loop.** The purchase,
fidelity, scientific-calibration, persistence and NAV-settlement components are
present and coherent: purchases are catalog-priced and single-post, fidelity is
scoped to the covered source/field and never leaks hidden truth, forecasts are
scored against realised weather/price, strip-trial CIs are now settled into
state by Night, and information costs reconcile with NAV. However, the
information edge still does not reliably reach a *state-priced* decision: strip
trials have no input-decision consumer, the value-of-information tool is
descriptive only, and the only advice-to-settlement bridge is a generic,
server-capped sale/contract rail. The strategy's premise ("turn information
into better marketing and agronomy decisions") is therefore only partly
realised; profitability of the narrow loop is not established (no run was
executed).

## Stage verdicts

| Stage | Report | Verdict |
| --- | --- | --- |
| 1. Portfolio purchase | [01-portfolio-purchase.md](01-portfolio-purchase.md) | **PASS** — exposed, reachable, catalog-priced, executed once with state-bound ids |
| 2. Fidelity | [02-fidelity.md](02-fidelity.md) | **PASS** for scoping and truth concealment |
| 3. Forecast skill | [03-forecast-skill.md](03-forecast-skill.md) | **PASS** for scoring; forecast is not consumed (F110-05) |
| 4. Trial inference | [04-trial-inference.md](04-trial-inference.md) | **PARTIAL** — CI settled, but no input-decision consumer (F110-01); recommendation unreachable for 1–2 year trials (F110-04) |
| 5. Settlement | [05-settlement.md](05-settlement.md) | **PARTIAL** — costs durable and NAV-reconciled; marketing payoff only the capped generic advice rail; VOI readout descriptive |

## Findings summary

| ID | Severity | Status |
| --- | --- | --- |
| F110-01 / INF-01 | High | Open — no state-priced decision bridge for the information portfolio |
| F110-04 | High | Open — strip-trial recommendation unreachable for 1–2 year durations (default 2) |
| F110-05 | Low | Open — forecasts free and unconsumed |
| F110-03 | Low | Open — `get_sensors` omits promised per-focus noise multipliers |
| INF-02 | Low | Open — identical strip trials can be re-started repeatedly |

Counts: 0 Critical, 2 High, 0 Medium, 3 Low. Full evidence, exact fixes and
positive/negative regression scenarios are in
[findings-and-fixes.md](findings-and-fixes.md).

## Re-audit guard (post-remediation notes)

Confirmed as resolved in current source and **not** re-reported as open:
`one infoEconomyToolEntries registry view with state-bound, catalog-priced
buy_sensor/subscribe`; `fidelity centralized`; `strip-trial CI ... wired into
Night settlement`; `F110-02 NAV residual` (now keyed on sensor id via
`sensorCapitalCents`). Still open and re-verified at current symbol owners:
F110-01/INF-01 and INF-02 (plus the still-visible F110-03 and the residual
F110-04/05 items above).

## Report contents

- [01-portfolio-purchase.md](01-portfolio-purchase.md)
- [02-fidelity.md](02-fidelity.md)
- [03-forecast-skill.md](03-forecast-skill.md)
- [04-trial-inference.md](04-trial-inference.md)
- [05-settlement.md](05-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Design docs read first (non-test Markdown directly under `lat.md/`, plus root
  `README.md` and `CHANGELOG.md`), focusing on
  `lat.md/information-programs.md#Sensors and subscriptions`,
  `#Information dating`, `lat.md/precision-agronomy.md#Strip trials` and
  `lat.md/events-markets.md#Markets and prices`.
- Reality re-derived source-first: `TOOL_REGISTRY` →
  `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` →
  dispatcher `normalizeToolArgKeys`/`validateToolArgs` → handler → engine
  mutation → scheduler/Night → observation/alert → ledger/scoring → invariants.
- Evidence classes used: **source-verified** (cited line-level source reading),
  **historical** (prior report IDs used only as leads). Committed artifacts are
  dated evidence and were not treated as proof of current behaviour.
- No source, test, catalog, configuration or `lat.md/` file was modified.
- Runtime probes were not performed (no operator authorisation sought); no
  `bun test`, full check chain or live model provider was run.

