# Milk-component and SCC farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

Lactation, component derivation, SCC discounting and cold-chain mechanics are live and settled, and worker skill now reaches realized price (prior MC-02 resolved). One material gap remains: the sale path clamps `tankTempC` to the safe maximum before calling `milkAndBlock`, making its `TEMPERATURE` rejection unreachable at sale while collection honours the raw persisted value (MC-01, High). Two Low items: SCC thresholds are scattered across three modules with no shared constant (MC-03), and no persona-specific counterfactual exists (MC-04). **Source-only** audit; no runtime success claimed.

- **Technical support:** Partially functional — components/SCC/price execute; sale-vs-collect temperature parity is broken.
- **Economic viability:** Not verifiable — committed lens `18-milk-components-scc-farmer` is dated evidence.

## Scope and run parameters

Persona: milk-quality specialist deriving fat/protein, holding SCC inside premium gates, protecting the cold chain, selling component-priced milk. Out of scope: genetics, ration formulation, dairy processing, direct marketing. Seed would be `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail); opening: dairy opening with a milking parlor or serviced robotic milker; horizon 365 days. **No probe run — runtime not re-probed.**

## Method and evidence labels

Current `lat.md/` implementation-map docs, root `README.md`/`CHANGELOG.md`, and current `src/` registry, schema-fallback, dispatcher, dairy-operations, herd-health, sale-gate, observe and invariant symbols were read directly. Prior findings were leads only. No `bun test`, check chain, CLI, provider or probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

## Severity counts (current open)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 1 | 0 | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Lactation | Fully functional | [stage-2-lactation.md](stage-2-lactation.md) |
| 3 | Components | Fully functional | [stage-3-components.md](stage-3-components.md) |
| 4 | SCC | Partially functional | [stage-4-scc.md](stage-4-scc.md) |
| 5 | Cold chain | Partially functional | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6 | Sale | Partially functional | [stage-6-sale.md](stage-6-sale.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **MC-01 (High):** sale clamps `tankTempC` to `TANK_TEMP_SAFE_MAX_C` before `milkAndBlock`, so the `TEMPERATURE` block is unreachable at sale.
- **MC-03 (Low):** mastitis/welfare/discount/rejection SCC thresholds spread across three modules without a shared constant.
- **MC-04 (Low):** no persona-specific premium-vs-warm-vs-missed-milking counterfactual.

## Now-fixed / resolved since prior audits

- Prior MC-02 "`milkComponentPricing.skillFactor` has no live caller": **resolved** — collection passes `skillFactor: workerSkillFactor(state, boundMilker)` into `milkComponentPricing` (`tools/livestock/registry-livestock.ts:1405`); factor clamped in `engine/dairy-operations.ts:755-757`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: High 1, Low 2. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
