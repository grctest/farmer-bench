# Dairy-cull and replacement farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

Cull quoting, buying, housing caps, arrival standstill, all-outlet sale gates and processing/auction settlement are live. Current source still lets `buyLivestock` accept caller `lactating`/`lactationDay` while charging the fixed catalog price, so productive lactation can be bought at open-heifer price. The prior "replacement-rate helpers have no live caller" gap is **resolved** — `replacementTargetForHerd` is now projected by `get_herd_status` and `get_genetics`. A committed cull lens exists but is dated evidence. Source-only audit; no runtime success claimed.

- **Technical support:** Partially functional — the buy-cull-replace loop executes; purchase lactation pricing is caller-controlled.
- **Economic viability:** Not verifiable — lens `45-cull-cow-sale-farmer` exists, but it is dated evidence and does not isolate this persona's disciplined turnover.

## Scope and run parameters

Persona: herd-turnover manager culling on value, sourcing replacements honestly, respecting housing caps/arrival standstills and routing culls to the best outlet. Out of scope: mate selection, ration formulation, health programmes, milk processing, household/succession. Default `standard` detail; `realism_v1` adds cohort/individual detail. Horizon 365 days. Probe seed would be `--seed 1`. **No probe run** — runtime behavior **not re-probed**.

## Method and evidence labels

Prompt, non-test `lat.md/` implementation-map docs, `README.md`/`CHANGELOG.md` and current `src/` registry, dispatcher, livestock-sales, breeding, cohorts, ration, housing, genetics, sale-gate, processing, observe, ledger and invariants symbols were read directly. Prior findings were historical leads. No `bun test`, check chain, CLI, provider or probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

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
| 2 Cull signals | Fully functional | [stage-2-cull-signals.md](stage-2-cull-signals.md) |
| 3 Replacement sourcing | Partially functional | [stage-3-replacement-sourcing.md](stage-3-replacement-sourcing.md) |
| 4 Arrival discipline | Fully functional | [stage-4-arrival-discipline.md](stage-4-arrival-discipline.md) |
| 5 Cull outlets | Fully functional | [stage-5-cull-outlets.md](stage-5-cull-outlets.md) |
| 6 Rate pressure | Partially functional | [stage-6-rate-pressure.md](stage-6-rate-pressure.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **DC-01 (High):** `buyLivestock` passes caller `lactating`/`lactationDay` into `purchaseLactationDay` but charges the fixed catalog `purchase_price_cents_per_head ?? 10000` (source-verified).
- **DC-02 (Low, downgraded):** `replacementTargetForHerd` is now observable in `get_herd_status`/`get_genetics` but still advisory — no live buy/cull decision driver (source-verified).
- **DC-03 (Low):** no disciplined-vs-overholding counterfactual; committed lens 45 exists but is dated evidence.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
