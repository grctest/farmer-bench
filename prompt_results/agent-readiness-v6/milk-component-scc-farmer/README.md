# Milk-component and SCC farmer — agent readiness v6 (source-first re-audit)

## Overall verdict: Partially functional

Component derivation, SCC pricing, lactation/cold-chain math, SCC diagnostics and collection/sale handlers are live and consume persisted truth; caller thermometer readings are correctly ignored. One material defect breaks the advertised collect/sell parity: `sellLivestockProduct` clamps the tank temperature to the safe maximum before calling `milkAndBlock`, so its `TEMPERATURE` rejection branch is unreachable while `collect` can reject on temperature. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — computation and most gates are live; the warm-tank sale gate is clamped away.
- **Economic viability:** Not verifiable — no authorized fixed-seed premium-vs-warm-vs-withdrawn counterfactual; committed reference seeds 1–3 are unprofitable (committed-artifact).

## Scope and run parameters

Persona: milk-quality specialist deriving fat/protein, holding SCC inside premium gates, protecting the cold chain and selling component-priced milk. Out of scope: genetics, ration formulation, dairy processing, direct marketing, household/succession. Default `standard` detail; `realism_v1` cohort/individual detail tested separately where relevant. Horizon 365 days. Any authorized probe would use `--seed 1`; **no probe was run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt read in full; non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md` and current `src/` registries, dairy engine, calibrated dairy, diagnostics, cold-chain, collect/sale handlers and settlement code were traced. Prior audits were historical leads only. No `bun test`, check chain, CLI, provider or probe was run. Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Lactation | Fully functional | [stage-2-lactation.md](stage-2-lactation.md) |
| 3 Components | Partially functional | [stage-3-components.md](stage-3-components.md) |
| 4 SCC | Partially functional | [stage-4-scc.md](stage-4-scc.md) |
| 5 Cold chain | Partially functional | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6 Sale | Partially functional | [stage-6-sale.md](stage-6-sale.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **MC-01 (High):** sale passes `Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)` to `milkAndBlock`, disabling the `TEMPERATURE` block that `collect` can fire.
- **MC-02 (Medium):** `milkComponentPricing.skillFactor` has no live caller, so the advertised persisted-worker-skill price effect is dead.
- **MC-03 (Low):** mastitis diagnostic (>250), sale/welfare SCC bands (200/400) and discount bands (200/400/1000) are defined in separate modules without one published table.
- **MC-04 (Low):** no premium-vs-neglected profitability counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
