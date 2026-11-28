# Mineral-and-copper-safety farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

Mineral dosing, deficiency flags, copper toxicity, BCS/hazard effects, withdrawal and all-outlet sale gates are live and settled. Current source still yields different sale-gate withdrawal scope for one copper dose between `standard` (group treatment blocks the whole herd) and realism detail (at most 100 stamped individuals, leaving clean animals with a mixed-withdrawal code) — the prior gap is partly mitigated because `applyCopperPoisoning` now exposes a `capped` flag. Caller-forged deficiency flags and uncalled hazard helpers from the prior audit are **refuted**. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — dosing, toxicity and withdrawal work; detail-level gate parity and read/commit convergence remain.
- **Economic viability:** Not verifiable — no authorized fixed-seed mineral counterfactual; reference seeds 1–3 unprofitable (README.md:3, committed-artifact).

## Scope and run parameters

Persona: trace-mineral balancer correcting deficiencies with balanced minerals while respecting copper-toxicity limits and withdrawal days. Out of scope: energy rations, breeding, health programmes, marketing, household/succession. Default `standard` detail; `realism_v1` adds cohort/individual detail. Horizon 365 days. Probe seed would be `--seed 1`. **No probe run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt, non-test `lat.md/` implementation-map docs, `README.md`/`CHANGELOG.md` and current `src/` registry, dispatcher, nutrition, depth, health, reserves, ration, tick, followups, sales, observe, ledger, scoring and invariants symbols were read directly. Prior findings were historical leads. No `bun test`, check chain, CLI, provider or probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

## Severity counts (current open)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Balancing | Fully functional | [stage-2-balancing.md](stage-2-balancing.md) |
| 3 Deficiency evidence | Fully functional | [stage-3-deficiency-evidence.md](stage-3-deficiency-evidence.md) |
| 4 Copper assessment and consequence | Partially functional | [stage-4-copper-assessment-and-consequence.md](stage-4-copper-assessment-and-consequence.md) |
| 5 Withdrawal and sale gates | Partially functional | [stage-5-withdrawal-and-sale-gates.md](stage-5-withdrawal-and-sale-gates.md) |
| 6 Hazard and condition interplay | Fully functional | [stage-6-hazard-and-condition-interplay.md](stage-6-hazard-and-condition-interplay.md) |
| 7 Cost, profit, and repeatability | Not verifiable | [stage-7-cost-profit-and-repeatability.md](stage-7-cost-profit-and-repeatability.md) |

## Top open issues

- **MN-01 (Medium):** the 100-head attribution cap yields different sale-gate withdrawal outcomes by detail level; `capped` is now surfaced but gate parity is not (source-verified).
- **MN-02 (Low):** `assess_copper_risk` reads via `assessCopperRisk` and commits via a separate `assessCopperPoisoning` call; both share the helper but are not the same object (source-verified).
- **MN-03 (Low):** no balanced-vs-deficiency-vs-copper counterfactual (committed-artifact).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
