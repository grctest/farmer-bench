# Findings and fixes — dairy-cull and replacement farmer (current-source re-audit)

Source-only snapshot dated 2026-11-28. No test, probe, CLI or provider was run; proposed regressions are not executed. Every prior claim was re-derived from current source.

## Still open

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| DC-01 | High | 3,7 | `buyLivestock` accepts caller `lactating:true` and `lactationDay` (clamped 0..305) into `purchaseLactationDay`, while price stays at fixed catalog `purchase_price_cents_per_head ?? 10000` — a productive mid-lactation milker can be bought at open-heifer price | `tools/livestock/registry-livestock-sales.ts:1562-1576`; `engine/dairy-operations.ts#purchaseLactationDay:214` (source-verified) | Price lactation state from a catalog-derived curve, or refuse caller lactation day and derive from purchase age/breeding | A day-100 lactating purchase costs more than an open replacement at equal head | An open purchase still starts at lactation day 0 with the catalog price |
| DC-02 | Low (was Medium) | 1,6,7 | `replacementRate`/`replacementTargetForHerd` are now projected in read tools but remain advisory — no buy/cull decision or alert consumes them | `engine/livestock-genetics.ts#replacementRate:361`, `#replacementTargetForHerd:611`; callers `tools/livestock/registry-livestock-depth.ts:719`, `tools/registry/foundation.ts:324` (source-verified) | Wire the target into `buyLivestock` availability/advice or `SalesCullObservation` with an enabling tool, or label explicitly advisory | A herd below target raises a named replacement alert | A herd at/above target raises no replacement pressure |
| DC-03 | Low | 7 | No disciplined-vs-overholding-vs-overpaying counterfactual; committed lens 45 exists but is dated evidence | `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens 45, metric nav, seed 3); `README.md:3` (committed-artifact) | Publish a fixed-seed turnover lens with a reviewed floor | Disciplined turnover shows a positive productive-head/NAV delta | Overpaying/overholding shows empty-stall and fee losses |

Severity tally: High 1, Low 2.

## Now fixed / resolved in current source (historical)

- Prior DC-02 "no live caller outside their own module": **resolved** — `replacementTargetForHerd` is imported and called in `registry-livestock-depth.ts:719` (get_genetics: replacementRate/TargetHead/Due at :756-758) and `foundation.ts:324` (get_herd_status replacement block) (source-verified). The residual "advisory only" concern is downgraded to Low (DC-02).
