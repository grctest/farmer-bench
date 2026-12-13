# Findings and fixes - three-enterprise shared-capacity farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days. Contended resources: labour pool, flower cooler, power budget. Runtime not re-probed; all findings source-verified.

Counts: Critical 0, High 0, Medium 1, Low 1.

## TESC-01 (Medium) - Shared-asset costs have no enterprise attribution

- Evidence class: source-verified.
- Where: `src/farmbench/engine/scheduler/work-orders.ts#WorkOrderState.enterpriseId` (line 427, defaulted at line 608), observation only in `src/farmbench/engine/observe-views.ts` (lines 4219-4221); `src/farmbench/engine/ledger.ts` postings have no enterprise field; `src/farmbench/engine/scoring.ts#computeNav` aggregates farm-wide.
- Why: fuel for the shared generator, cooler service and crew wages post to farm accounts (`utilities`, `repairs`, `labour`) with no `enterpriseId`. The scheduler knows each order's enterprise and even round-robins on it (`sortWorkOrders`), but that identity is dropped at settlement. An agent running dairy + flowers + apiary cannot tell whether the apiary covers its share of power or the flowers cover the cooler, so scaling/dropping an enterprise is guesswork. Whole-farm NAV is not wrong; decision support is missing.
- Fix: thread `order.enterpriseId` into the ledger posting metadata (or a per-enterprise allocation record written beside the posting) for fuel, automation wear, cooler service and labour; add an enterprise economics readout that sums revenue minus allocated cost per enterprise, and expose it through `get_enterprise_status`.
- Positive regression: one shared generator fuel debit is split across the three enterprises' allocation records and their sum equals the posted cents.
- Negative regression: a single-enterprise farm's ledger and NAV are unchanged, and the allocation readout shows one enterprise with the full cost.

## TESC-02 (Low) - Published default crew is ignored

- Evidence class: source-verified.
- Where: `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES` (lines 86-90) and `#capacityResourcesForState` (line 408).
- Why: the default advertises `crew: 2`, but the function always returns `crew: 1 + employed`, so a caller that has no labour seam and passes the default still gets one hand. The constant is dead and the comment ("fallback for callers with no state") does not match the code.
- Fix: either honour `base.crew` when no labour seam exists, or set the default to 1 and document that the owner is the only implicit hand.
- Positive regression: a state with no labour seam and `base.crew: 2` yields two crew slots.
- Negative regression: a farm with two employed hands yields three crew regardless of `base`.

## Prior F105 items

- Scheduler arbitration, pause/resume and capacity derivation are present in current source and not re-reported as open.
- F105-01 is re-derived as TESC-01.
