# Findings and fixes — colostrum-and-neonatal farmer

Current-source snapshot; fixes and regressions are proposed, not applied or executed. Prior findings were re-checked: CN-A, CN-B, CN-C, CN-E and CN-F are **closed** in current source.

| ID | Severity | Stage | Grounded finding | Current source path / symbol | Proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| CN-D | Medium | 2, 7 | Both `give_colostrum` and `manage_livestock action=colostrum` mutate `herd.colostrum.reserveL` and fed/missed counts but post no ledger entry and consume no purchased colostrum-replacer lot, so the two-day survival intervention has no direct cash trace. | src/farmbench/tools/registry/foundation.ts#give_colostrum; src/farmbench/tools/livestock/registry-livestock-followups.ts#colostrumFollowup; src/farmbench/engine/livestock-nutrition.ts#giveColostrum | Post a state-derived per-litre veterinary debit/cash credit or consume a `colostrum-replacer` inventory lot once per feeding and return `costCents`; keep the no-reserve path free. | A fed calf debits the published per-litre cost; a missed window produces no charge. | Herds with no colostrum reserve remain unbilled and survival math is unchanged. |
| CN-G | Low | 7 | No paired timely-vs-missed colostrum counterfactual or profitability floor is published; the reference baseline is dated and seed 1 is unprofitable. | src/farmbench/runner/scenario-library.ts#runLensCounterfactual; docs/reference/scripted-year-baseline.json (committed-artifact) | Publish a neonatal lens with surviving weaned-head and NAV deltas on a profitable seed and a reviewed floor. | Timely care shows a positive survival/NAV delta. | Missed care shows non-positive delta and fails closed. |

Severity tally: Medium 1, Low 1.
