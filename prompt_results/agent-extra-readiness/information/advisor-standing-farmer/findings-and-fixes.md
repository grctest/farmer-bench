# Findings and fixes — advisor-standing farmer

Re-run against current `src/`. All findings **[source-verified]** with file/symbol and live-caller chain. No `[runtime-probed]` evidence (bun unavailable; no provider authorization).

## F1 — MEDIUM: standing weighting changes advice text only, not a decision (partially fixed)

`src/farmbench/engine/advisories.ts#advisorAdvice:60-104` now derives `STANDING_WEIGHT` and a qualifier line (prior "ignores standing" finding partially fixed), but the live caller `src/farmbench/tools/registry/info-advice.ts:331-334` passes only `{cashCents, fieldCount}` — not the debt/line-derived band from `get_standing` (`observe.ts:1337-1341`). No consumer reads `standingWeight` to alter a recommendation the agent acts on. Source accuracy/bias weighting (`adviceQualityMultiplier`) is a separate authority. **[source-verified]**

**Fix:** pass `standingRating({cashCents, debtCents, operatingLineCents}).standing` into `advisorAdvice`, publish `appliedWeighting`, and apply it to a concrete plant/spray recommendation recorded on the work order.

## F2 — MEDIUM: `reputationPriceMultiplier` is live but not connected to advisor standing (residual)

`src/farmbench/engine/reputation.ts#reputationPriceMultiplier:106` is consumed by `src/farmbench/engine/market-sale-paths.ts:237` and `src/farmbench/engine/buyer-standing.ts:64,112` — a real settlement signal — but takes a reputation `score`, not the `StandingBand` from `standingRating`. No path feeds the advisor band into it. **[source-verified]**

**Fix:** map `StandingBand` to a bounded score and feed the same multiplier, or document advisor band and reputation as independent authorities.

## F3 — LOW: no tool payload surfaces band and weighting together (residual)

`get_advice` (`info-advice.ts:205,331-349`) has no structured `standing`/`weighting` field (the band appears only inside `lines` text); `get_standing` (`observe.ts:1330-1350`) has no advice; `get_info_network` (`observe.ts:1429-1443`) calls neither helper. **[source-verified]**

**Fix:** add `standing` and `appliedWeighting` to `get_advice`, and a compact `standingBand`/`adviceSummary` to `get_info_network` if cross-surface correlation is required.

## Now-fixed items

- **Prior F1 HIGH — `advisorAdvice` ignores standing: PARTIALLY FIXED.** `src/farmbench/engine/advisories.ts#advisorAdvice:60-104` now accepts `standing`, computes `STANDING_WEIGHT`, appends a band/weight qualifier, and returns both on `AdvisorReport`. The "no weighting at all" seam is gone; the remaining gap is that weighting changes only text and the caller supplies cash only. **[source-verified]**
- **Prior passing check refined:** `advisorAdvice` does have a non-test caller (`get_advice`, `info-advice.ts:331`), so the suspicion "no non-test caller" was inaccurate; the weighting absence — now partially addressed — was the real issue. **[source-verified]**

## Passing checks

- Hidden truth omitted: `adviceObservation` (`info-network.ts:315-354`) returns no `truth`/noise draw; `advisorAdvice` returns no truth. **[source-verified]**
- Source-shaped advice is weighted by published accuracy/bias/conflict (`adviceQualityMultiplier`). **[source-verified]**
- Paid price advice reaches settlement through `adviceSaleDecision`/`sell_spot` — a separate live path. **[source-verified]**
