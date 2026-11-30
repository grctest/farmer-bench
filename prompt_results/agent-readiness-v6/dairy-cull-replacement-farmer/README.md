# Dairy-cull and replacement farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

The buy–cull–replace loop is live: cull quotes are state-derived, replacement pressure is projected into read tools, arrival standstill and sale gates are authoritative, and cull outlets settle through one gate. One High gap remains: `buyLivestock` accepts caller `lactating`/`lactationDay` while keeping a fixed catalog price, so a mid-lactation milker can be bought at open-heifer price (DC-01). Two Low items: replacement pressure is projected but still advisory (DC-02), and no persona counterfactual exists (DC-03). **Source-only** audit; no runtime success claimed.

- **Technical support:** Partially functional — cull/replace mechanics execute; purchase lactation pricing and decision wiring are incomplete.
- **Economic viability:** Not verifiable — committed lens `45-cull-cow-sale-farmer` is dated evidence.

## Scope and run parameters

Persona: herd-turnover manager culling on value, sourcing replacements honestly, respecting housing caps and arrival standstills, routing culls to the best outlet. Out of scope: mate selection, ration formulation, health programmes, milk processing. Seed would be `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail); opening: default benchmark dairy opening; horizon 365 days. **No probe run — runtime not re-probed.**

## Method and evidence labels

Current `lat.md/` implementation-map docs, root `README.md`/`CHANGELOG.md`, and current `src/` registry, schema-fallback, dispatcher, breeding, cohorts, cull, sale-gate, housing, genetics and observation symbols were read directly. Prior findings were leads only. No `bun test`, check chain, CLI, provider or probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

## Severity counts (current open)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 1 | 0 | 2 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Cull signals | Fully functional | [stage-2-cull-signals.md](stage-2-cull-signals.md) |
| 3 | Replacement sourcing | Partially functional | [stage-3-replacement-sourcing.md](stage-3-replacement-sourcing.md) |
| 4 | Arrival discipline | Fully functional | [stage-4-arrival-discipline.md](stage-4-arrival-discipline.md) |
| 5 | Cull outlets | Fully functional | [stage-5-cull-outlets.md](stage-5-cull-outlets.md) |
| 6 | Rate pressure | Partially functional | [stage-6-rate-pressure.md](stage-6-rate-pressure.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **DC-01 (High):** caller `lactating`/`lactationDay` buys a productive milker at the fixed catalog price.
- **DC-02 (Low):** `replacementRate`/`replacementTargetForHerd` are now projected but advisory — no buy/cull decision consumes them.
- **DC-03 (Low):** no disciplined-vs-overholding-vs-overpaying counterfactual.

## Now-fixed / resolved since prior audits

- Prior DC-02 "no live caller outside their own module": **resolved** — `replacementTargetForHerd` is imported/called at `tools/livestock/registry-livestock-depth.ts:719` and `tools/registry/foundation.ts:324`; residual advisory concern downgraded to Low.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: High 1, Low 2. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
