# Body-condition and reserve farmer — agent readiness v6

## Overall verdict: Partially functional

Body-condition derivation, trend, reserve cover, freeze effects, tiered shortage allocation and Night mortality are live, and `get_herd_status` publishes the key readouts. The persona's enabling path is broken by an advertised `feed_livestock` tool that is not registered, hunger/thirst tiers are gated behind realism detail, and sale pricing does not reward condition. Source-only audit; no runtime success is claimed.

- **Technical support:** Partially functional — monitoring and mortality settle, but the advertised recovery tool name and standard-detail tier visibility are missing.
- **Economic viability:** Not verifiable — no condition/reserve counterfactual; committed reference seed 1 is unprofitable.

## Scope

Persona: a condition watcher scoring body condition, trending direction and keeping feed/water reserves above the mortality line through freezes. Out of scope: ration formulation, breeding, health programmes, price strategy, household life. Horizon: 365 days; `standard` herd detail is the default, with `realism_v1` cohort/individual detail noted where relevant.

## Method and evidence

Prompt read in full; non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` livestock registries, reserve/condition engines, Night tick, forage, observation and settlement code were traced. Prior `agent-readiness-v4` findings were consulted only after current-source analysis as leads. No tests, check chain, CLI, scripts, probes or providers were run.

Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 2 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Scoring | Partially functional | [stage-2-scoring.md](stage-2-scoring.md) |
| 3 Reserves | Partially functional | [stage-3-reserves.md](stage-3-reserves.md) |
| 4 Shortage tiers | Partially functional | [stage-4-shortage-tiers.md](stage-4-shortage-tiers.md) |
| 5 Mortality | Partially functional | [stage-5-mortality.md](stage-5-mortality.md) |
| 6 Recovery | Not functional | [stage-6-recovery.md](stage-6-recovery.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **BC-01 (High):** `reserveAlerts`/`nutritionShareAlerts` advertise `enablingTool:'feed_livestock'`, but no such tool is registered; the real path is `manage_livestock action=feed`.
- **BC-02 (Medium):** worst hunger/thirst tier and affected-head counts are only projected in realism cohort detail; standard herd status has no share-tier view.
- **BC-03 (Medium):** auction/cull book value prices weight and genetics only, so condition vigilance is not rewarded at sale.
- **BC-04 (Low):** no persona-specific profitability floor/counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
