# Stage 1 — Standing contract

## Question

Does `standingRating` compute a published advisor standing band from observable behavior?

## Intended contract (docs)

`lat.md/information-programs.md#Advice and rumours` (lines 7–11) says advice sources carry explicit accuracy and bias and that published advice omits hidden truth. `lat.md/community-welfare.md#Counterparty reputation` (lines 19–23) says reputation bands price trust per counterparty and are earned through sale behavior. `lat.md/engine-support.md#Advisories and evidence` (lines 13–17) names `src/farmbench/engine/advisories.ts#standingRating` as the helper that "grades standing." The audit lens asks whether these bands are a *live trust signal*.

## What works

- `standingRating` is a real, closed, deterministic function: `src/farmbench/engine/advisories.ts#standingRating:36-49` maps `{cashCents, debtCents, operatingLineCents}` to a closed `StandingBand` of `good | watch | poor` (`advisories.ts:10`) using published thresholds (cash < −200,000 or debt > line → poor; cash < 0 or debt > 0 → watch; else good).
- It has one live caller: `src/farmbench/tools/registry/observe.ts#observeToolEntries` → `get_standing` at `observe.ts:1126`. The `--seed 1` probe confirmed the band tracks its inputs: cloned finance blocks with (cash 10M/debt 0/line 1M), (cash 10M/debt 500k), and (cash 10M/debt 2M) produced `standingRatingFn` = `good`, `watch`, `poor`, and `get_standing.standing` = the same three values.
- The band is stable across a full season: after 1460 ticks the seed-1 run still reports `standingAtEnd: "good"` with cash positive.

## What is broken or missing for an AI agent

- **It is a financial band of the farm itself, not an advisor standing band.** `standingRating`'s only inputs are the farm's own cash, debt and line (`advisories.ts:36-49`); it never reads an advisor id, an advice outcome, or a counterparty record. `PUBLISHED_ADVICE_SOURCES` (`src/farmbench/engine/info-network.ts:48-129`) carry `accuracy`/`bias` but no standing field. The lens's central object — a per-advisor standing band — does not exist in the model.
- **The band is not earned through behavior in the advice system.** Unlike `reputationBand` (`src/farmbench/engine/reputation.ts:51-58`, fed by `recordSaleReputation` / `recordDefaultReputation` at lines 154-176), no helper ever writes an advisor standing after an advice read. `get_advice` increments only `adviceVisits` (`info-advice.ts:231`), never a standing score.
- **`get_standing`'s description is misleading.** `observe.ts:1124` describes the tool as "Return counterparty standing," but the headline `standing` field is the farm's financial band; counterparty trust lives in the separate `reputation` array (`observe.ts:1139`). An agent reading the description cannot tell that `standing` and `reputation` are unrelated systems.

## Fix

1. Either introduce a real per-advisor standing record (keyed by `sourceId`, moved by advice accuracy/settlement) and have `standingRating` consume it, or rename the current helper to `financeStandingRating` and stop describing it as advisor/counterparty standing in `observe.ts:1124` and `lat.md/engine-support.md#Advisories and evidence`.
2. If a trust band is intended, wire it into the advice path (Stage 4) so it is more than a label.
3. Add a `@lat` backlink from `advisories.ts#standingRating` to `lat.md/information-programs.md#Advice and rumours` if the standing is meant to be an advice concept; today the only backlink is `// @lat: [[engine-support#Engine support utilities#Advisories and evidence]]` at `advisories.ts:34`.

## Evidence citations

`src/farmbench/engine/advisories.ts#StandingBand:10`, `#standingRating:36-49`; `src/farmbench/tools/registry/observe.ts#get_standing:1120-1143`; `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES:48-129`; `src/farmbench/engine/reputation.ts#reputationBand:51-58`, `#recordSaleReputation:154-161`; `--seed 1` probe fields `standingRatingFn`, `standingTool`, `standingAtEnd`.
