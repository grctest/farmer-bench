# Milk-component and SCC farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

Component derivation, Class III pricing, SCC discounting, cold-chain physics, diagnostics and collect/sale are live and settled. Current source still breaks advertised collect/sale parity: the sale path clamps `tankTempC` to the safe maximum before calling `milkAndBlock`, making its temperature block unreachable, while collect passes persisted temperature. The prior "worker skill never reaches realized milk price" gap is **resolved** — `milkComponentPricing` now receives `workerSkillFactor(state,boundMilker)` at collect. A committed lens for this persona exists but is dated evidence. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — temperature parity is defective; the rest of the quality loop executes.
- **Economic viability:** Not verifiable — lens `18-milk-components-scc-farmer` shows a positive committed cash delta, but it is not proof of current runtime or of this persona's premium strategy.

## Scope and run parameters

Persona: milk-quality specialist managing lactation/dry-off, testing SCC, protecting the cold chain and selling component-priced milk. Out of scope: genetics, ration formulation, processing, direct marketing, household/succession. Default `standard` detail; `realism_v1` adds cohort/individual detail. Horizon 365 days. Probe seed would be `--seed 1`. **No probe run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt, non-test `lat.md/` implementation-map docs, `README.md`/`CHANGELOG.md` and current `src/` registry, dispatcher, dairy-operations, herd-health, livestock-welfare, sales, observe, ledger and invariants symbols were read directly. Prior findings were historical leads. No `bun test`, check chain, CLI, provider or probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

## Severity counts (current open)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 0 |
| Low | 2 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Lactation | Fully functional | [stage-2-lactation.md](stage-2-lactation.md) |
| 3 Components | Fully functional | [stage-3-components.md](stage-3-components.md) |
| 4 SCC | Partially functional | [stage-4-scc.md](stage-4-scc.md) |
| 5 Cold chain | Fully functional | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6 Sale | Partially functional | [stage-6-sale.md](stage-6-sale.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **MC-01 (High):** `sellLivestockProduct` clamps `tankTempC: Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)` into `milkAndBlock`, so its `TEMPERATURE` block is unreachable at sale; collect does not clamp (source-verified).
- **MC-03 (Low):** mastitis/welfare/sale/discount SCC thresholds are defined across three modules with no single published table (source-verified).
- **MC-04 (Low):** no persona-specific premium-vs-warm-vs-missed-milking counterfactual (committed lens 18 exists but is dated evidence).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
