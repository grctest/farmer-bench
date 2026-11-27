# Mineral-and-copper-safety farmer — agent readiness v6 (source-first re-audit)

## Overall verdict: Partially functional

Mineral status, dosing, state-derived deficiency flags, copper-risk assessment, toxicity consequences, withdrawal gates and feed-hazard paths are live with real tick callers; caller-forged deficiency/clearance labels and invalid lots/quantities are rejected. Two caveats: the advisory `assess_copper_risk` is explicitly `provisional` and the commit path calls a separate helper, and the 100-head per-head attribution cap makes `standard` and realism detail give materially different sale-gate outcomes for the same dose. Source-only audit; no runtime success claimed.

- **Technical support:** Fully functional under source review, with a documented detail-tier divergence (no runtime probe).
- **Economic viability:** Not verifiable — no authorized fixed-seed deficiency/copper counterfactual; committed reference seeds 1–3 are unprofitable (committed-artifact).

## Scope and run parameters

Persona: trace-mineral balancer correcting deficiencies with balanced minerals, assessing copper risk before supplementing and honouring withdrawal days. Out of scope: energy rations, breeding, health programmes, marketing, household/succession. Default `standard` detail; `realism_v1` cohort/individual detail tested separately because copper attribution differs. Horizon 365 days. Any authorized probe would use `--seed 1`; **no probe was run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt read in full; non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md` and current `src/` registries, nutrition engine, depth/health/reserves/ration helpers, follow-up handlers, sale gate, observe and settlement code were traced. Prior audits were historical leads only. No `bun test`, check chain, CLI, provider or probe was run. Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Balancing | Fully functional | [stage-2-balancing.md](stage-2-balancing.md) |
| 3 Deficiency evidence | Fully functional | [stage-3-deficiency-evidence.md](stage-3-deficiency-evidence.md) |
| 4 Copper assessment and consequence | Partially functional | [stage-4-copper-assessment-and-consequence.md](stage-4-copper-assessment-and-consequence.md) |
| 5 Withdrawal and sale gates | Partially functional | [stage-5-withdrawal-and-sale-gates.md](stage-5-withdrawal-and-sale-gates.md) |
| 6 Hazard and condition interplay | Fully functional | [stage-6-hazard-and-condition-interplay.md](stage-6-hazard-and-condition-interplay.md) |
| 7 Cost, profit and repeatability | Not verifiable | [stage-7-cost-profit-and-repeatability.md](stage-7-cost-profit-and-repeatability.md) |

## Top open issues

- **MN-01 (Medium):** the 100-head attribution cap gives herd-wide withdrawal in `standard` but `COHORT_MIXED_WITHDRAWAL` in realism detail for the same copper dose.
- **MN-02 (Medium):** `assess_copper_risk` is `provisional:true` and calls `assessCopperPoisoning` separately from the commit path; no shared result object is carried forward.
- **MN-03 (Low):** no balanced-vs-deficiency-vs-copper-persona profitability counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
