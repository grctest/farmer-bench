# Findings and fixes — colostrum-and-neonatal farmer

Current-source re-audit dated 2026-11-29. Fixes and regressions are proposed, not applied or executed. All gaps were re-verified against current source.

## Still open

| ID | Severity | Stage | Grounded finding (source-verified) | Current source / symbol | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| CN-D | Medium | 2, 7 | Both `give_colostrum` (via `manageLivestock action=colostrum`) and the follow-up handler mutate `herd.colostrum.reserveL` and fed/missed counts but post no ledger entry and consume no purchased colostrum-replacer lot (`registry-livestock-followups.ts:838-891`), so the two-day survival intervention has no direct cash trace. | `tools/registry/foundation.ts#give_colostrum`; `tools/livestock/registry-livestock-followups.ts#colostrumFollowup`; `engine/livestock-nutrition.ts#giveColostrum` | Post a state-derived per-litre veterinary debit/cash credit or consume a `colostrum-replacer` inventory lot once per feeding and return `costCents`; keep the no-reserve path free. | A fed calf debits the published per-litre cost; a missed window produces no charge. | Herds with no colostrum reserve remain unbilled and survival math unchanged. |
| CN-G | Low | 7 | No paired timely-vs-missed colostrum counterfactual or profitability floor is published; `V6_PERSONA_LENS_IDS` has no neonatal lens and the reference baseline is dated with seed 1 unprofitable. | `runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Publish a neonatal lens with surviving weaned-head and NAV deltas on a profitable seed and a reviewed floor. | Timely care shows a positive survival/NAV delta. | Missed care shows non-positive delta and fails closed. |

Severity tally: Medium 1, Low 1. Total 2.

## Now fixed / resolved (verified in current source)

- **CN-A:** `livestock-nutrition.ts#colostrumStatus` uses `COLOSTRUM_WINDOW_DAYS = 2` and `resetColostrumForYear`.
- **CN-B:** `mineralStatus` derives flags from state; `herdStatus` publishes `minerals: mineralStatus(herd, state.clock)`.
- **CN-C:** `assessCopperRisk` and `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` are live.
- **CN-E:** `damSideDystociaRisk`/`herdStatus` publishes a dam-side risk when sire weight is absent.
- **CN-F:** weaned-head accounting feeds sale and NAV.
