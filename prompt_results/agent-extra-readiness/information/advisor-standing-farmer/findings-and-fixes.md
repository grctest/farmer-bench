# Findings and fixes — advisor-standing farmer

All findings **[source-verified]** with file/symbol and live-caller chain. No runtime probe (`bun` unavailable; no provider authorization).

## F1 — HIGH: `advisorAdvice` has a live caller but ignores standing entirely

`src/farmbench/engine/advisories.ts#advisorAdvice:52-71` accepts `{cashCents, fieldCount}` and derives its lines from a cash band (`cashBand`, line 28). It never reads `standingRating`, `debtCents` or `operatingLineCents`. Its live caller is `src/farmbench/tools/registry/info-advice.ts#get_advice:331-349` (no sourceId path). `standingRating` (`advisories.ts:36-49`) is consumed only by `src/farmbench/tools/registry/observe.ts#get_standing:1330-1350`. The "standing-weighted advice" mechanic does not exist: changing the band changes only the `get_standing` display.

**Fix:** add `standing: StandingBand` to `advisorAdvice`'s input and derive an explicit weighting/qualifier from it; pass `standingRating({cashCents, debtCents, operatingLineCents}).standing` from `get_advice` and publish the applied weighting in the payload.

## F2 — HIGH: `reputationPriceMultiplier` is live but not connected to advisor standing

`src/farmbench/engine/reputation.ts#reputationPriceMultiplier:106` is consumed by `src/farmbench/engine/market-sale-paths.ts:237` and `src/farmbench/engine/buyer-standing.ts:64,112` — a real settlement signal. It takes a reputation `score`, not the `StandingBand` from `standingRating`. No path passes the advisor band into it, so the band has no price/trust effect analogous to reputation.

**Fix:** if standing is a trust signal, map `StandingBand` to a bounded score and feed the same multiplier; otherwise document the two as independent authorities.

## F3 — MEDIUM: no tool payload surfaces band and weighting together

`get_advice` (`info-advice.ts:205,331-349,482`) has no `standing`/`weighting` field; `get_standing` (`observe.ts:1330-1350`) has no advice; `get_info_network` (`observe.ts:1429-1443`) calls neither `advisorAdvice` nor `standingRating`. The stage-3 expectation is unmet.

**Fix:** add `standing` and `appliedWeighting` to `get_advice`, and include a compact `standingBand`/`adviceSummary` in `get_info_network` if cross-surface correlation is required.

## Passing checks (source-verified)

- `advisorAdvice` does have a non-test caller (`get_advice`, `info-advice.ts:331`) — part of the suspected seam is inaccurate, but the weighting absence is real.
- Hidden truth is omitted: `adviceObservation` (`info-network.ts:315-354`) returns no `truth`/noise draw; `advisorAdvice` returns no truth.
- Source-shaped advice is weighted by published source accuracy/bias/conflict (`adviceObservation`, `adviceQualityMultiplier`), just not by standing.
- Paid price advice does reach settlement through `adviceSaleDecision`/`sell_spot` (`market-advice.ts`, `lat.md/marketing-channels.md#Advice-led spot decisions`) — a separate, live advice path.
