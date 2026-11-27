# Dairy-cull and replacement farmer — agent readiness v6 (source-first re-audit)

## Overall verdict: Partially functional

Cull quotes are state-derived, the authoritative sale gate is shared across outlets, purchases respect species/housing caps and honest catalog prices, and processing/auction economics are engine-owned. Two gaps remain: a buyer can set `lactating`/`lactationDay` to buy a productive milker at the same fixed catalog price as an open replacement, and the published replacement-rate helpers have no live production caller. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — buy/cull/sell loops execute; replacement pressure is advisory only.
- **Economic viability:** Not verifiable — no authorized fixed-seed buy-cull-replace counterfactual; committed reference seeds 1–3 are unprofitable (committed-artifact).

## Scope and run parameters

Persona: herd-turnover manager culling on value, sourcing replacements without inventing performance, respecting housing caps/arrival standstills and routing culls to the best outlet. Out of scope: mate selection, ration formulation, health programmes, milk processing, household/succession. Default `standard` detail; `realism_v1` cohort/individual tested separately. Horizon 365 days. Any authorized probe would use `--seed 1`; **no probe was run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt read in full; non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md` and current `src/` registries, cull/purchase/processing/housing/sale-gate/observe/settlement code were traced. Prior audits were historical leads only. No `bun test`, check chain, CLI, provider or probe was run. Labels: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Cull signals | Fully functional | [stage-2-cull-signals.md](stage-2-cull-signals.md) |
| 3 Replacement sourcing | Partially functional | [stage-3-replacement-sourcing.md](stage-3-replacement-sourcing.md) |
| 4 Arrival discipline | Fully functional | [stage-4-arrival-discipline.md](stage-4-arrival-discipline.md) |
| 5 Cull outlets | Fully functional | [stage-5-cull-outlets.md](stage-5-cull-outlets.md) |
| 6 Rate pressure | Not functional | [stage-6-rate-pressure.md](stage-6-rate-pressure.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **DC-01 (High):** `buyLivestock` lets a caller set `lactating:true`/`lactationDay` (clamped 0..305) at the unchanged catalog price, inventing a productive replacement without paying for it.
- **DC-02 (Medium):** `replacementRate`/`replacementTargetForHerd` are advisory helpers with no live buy/cull caller.
- **DC-03 (Low):** no disciplined-vs-overholding-vs-overpaying turnover counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
