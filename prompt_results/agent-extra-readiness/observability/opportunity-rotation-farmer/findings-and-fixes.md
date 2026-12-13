# Findings and fixes

Severity counts: **1 Medium, 4 Low** (5 findings). Source-verified only; no
dispatcher probe was run in this batch (`verification.md`).

## Medium

### O-01 - Rotation is possible but neither guaranteed nor tested

- **Evidence:** `src/farmbench/engine/profit-opportunities.ts#assertOpportunityRelevanceCoverage`
  (lines 1009-1028) only asserts that each lever id has a relevance case.
  `engine/observe.ts#selectObservedOpportunities` (647-667) keeps the top eight
  after relevance sorting. No test references the selection function or the cap
  (content search over `tests/`).
- **Caller chain:** `profit-opportunities.ts#visibleProfitOpportunities:1031-1066`
  -> `observe-views.ts:4679` -> `observe.ts:647-667` -> `Observation.opportunities`.
- **Impact:** the doc claim "no lever is permanently starved"
  (`lat.md/tools.md:31`) is not enforced. A newly active domain's lever can stay
  below the permanently high-relevance levers (`crop` is a constant 30,
  `safety_training` 24 with any herd/worker, ...) for the whole season.
- **Fix:** add a rotation test over a pivot state (activate a domain and assert
  its lever enters the eight), or enforce fairness explicitly (e.g. a
  least-recently-shown tie-break per session or a per-family reserved slot), and
  correct the doc claim if starvation remains possible.

## Low

### O-02 - Reserved persona lever is hoisted ahead of relevance order

- **Evidence:** `observe.ts:651-666` puts `critical.slice(0, reserved)` before
  the relevance-sorted `rest`; `tools.md:31` describes descending relevance with
  a reserved slot.
- **Fix:** keep the global relevance order and reserve the slot only as a
  fallback when no critical lever is already in the top eight.

### O-03 - `domains` is not the rotation trigger

- **Evidence:** `profit-opportunities.ts` never imports `activeDomains` or
  `hasDomain`; relevance reads state seams directly (748-960).
  `active-domains.ts:11-35` is a separate, narrower list.
- **Fix:** either derive relevance from the domain list (and complete the list)
  or restate `state-model.md#Active domains` as an index rather than the
  rotation mechanism.

### O-04 - Zero-relevance available levers fill unused slots

- **Evidence:** `observe.ts:647-667` slices `rest` without a relevance filter;
  `profit-opportunities.ts:1031-1066` does not filter zero relevance.
- **Fix:** filter `relevance > 0` (or mark such rows `dormant: true`) before
  filling the slice.

### O-05 - Levers with unvalidated tools are dropped silently

- **Evidence:** `profit-opportunities.ts:1050-1060` and `observe.ts:3641-3655`
  return `[]` when validation fails.
- **Fix:** keep the row with a fallback enabling tool or emit a
  `PROFIT_LEVER_UNRESOLVED` notice naming the lever id.

## Verified negatives (suspicions that did not reproduce)

- The documented count matches the source: `tools.md:31` says up to eight and
  `MAX_OBSERVED_OPPORTUNITIES = 8` (`observe.ts:102`). The suspected "doc says
  four" is false in this tree.
- The slice is not a fixed leading catalog slice: it is relevance-sorted and
  availability-filtered (`profit-opportunities.ts:1031-1066`), so rotation to a
  newly active domain is possible.
- `get_profit_levers` does publish the full validated list rather than the
  truncated observation slice (`tools/registry/profit-levers.ts:34`).
