# Mineral-and-copper-safety farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

Mineral balancing, deficiency reporting, copper toxicity booking and withdrawal gating are live; prior concerns about caller-forged deficiency flags and uncalled hazard helpers were refuted. Two gaps remain: the 100-head copper attribution cap yields different sale-gate outcomes across detail levels and is not surfaced in the gate result (MN-01, Medium), and the read-only `assess_copper_risk` path re-computes rather than consuming the commit assessment (MN-02, Low). One Low item: no persona counterfactual (MN-03). **Source-only** audit; no runtime success claimed.

- **Technical support:** Partially functional — dosing/toxicity/withdrawal execute; attribution parity and read-commit consistency are incomplete.
- **Economic viability:** Not verifiable — no mineral lens in the committed counterfactual set.

## Scope and run parameters

Persona: trace-mineral balancer correcting deficiencies with balanced minerals, respecting copper-toxicity limits and withdrawal days. Out of scope: energy rations, breeding, health programmes, marketing. Seed would be `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail and changes copper attribution); opening: default livestock opening; horizon 365 days. **No probe run — runtime not re-probed.**

## Method and evidence labels

Current `lat.md/` implementation-map docs, root `README.md`/`CHANGELOG.md`, and current `src/` registry, dispatcher, livestock-nutrition, depth/health/reserves/ration, sale-gate, observe and invariant symbols were read directly. Prior findings were leads only. No `bun test`, check chain, CLI, provider or probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

## Severity counts (current open)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 1 | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Balancing | Fully functional | [stage-2-balancing.md](stage-2-balancing.md) |
| 3 | Deficiency evidence | Fully functional | [stage-3-deficiency-evidence.md](stage-3-deficiency-evidence.md) |
| 4 | Copper assessment and consequence | Partially functional | [stage-4-copper-assessment-and-consequence.md](stage-4-copper-assessment-and-consequence.md) |
| 5 | Withdrawal and sale gates | Partially functional | [stage-5-withdrawal-and-sale-gates.md](stage-5-withdrawal-and-sale-gates.md) |
| 6 | Hazard and condition interplay | Fully functional | [stage-6-hazard-and-condition-interplay.md](stage-6-hazard-and-condition-interplay.md) |
| 7 | Cost, profit and repeatability | Not verifiable | [stage-7-cost-profit-and-repeatability.md](stage-7-cost-profit-and-repeatability.md) |

## Top open issues

- **MN-01 (Medium):** 100-head attribution cap gives different sale-gate outcomes across detail levels; `capped` is surfaced but the gate has no `attributionCapped` field.
- **MN-02 (Low):** read risk and commit paths call `assessCopperRisk`/`assessCopperPoisoning` separately.
- **MN-03 (Low):** no balanced-vs-deficiency-vs-copper counterfactual.

## Now-fixed / refuted since prior audits

- Prior "caller-forged deficiency flags create/clear economic effects without diagnosis": **refuted** — `setMineralDeficiencies:216` validates flags against a published set; `mineralStatus:161`/`mineralBalanceReport:292` derive state from persisted flags.
- Prior "hazard helpers have no live tick caller": **refuted** — `feedHazardTrigger:91` (caller `:129`, `livestock-depth.ts`), `assessFeedHazard:313`, `feedHazardHealthFactor:149` and the Night active-feed-lot path in `advanceHerdForTick` are live.
- MN-01 prior "no capped disclosure": **partially resolved** — `applyCopperPoisoning:681` returns `capped` (`:723,:786`), but sale-gate parity is still absent.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 1, Low 2. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
