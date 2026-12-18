# Stage 1 — Standing contract

**Question:** does `standingRating` compute a published advisor standing band from observable behavior?

**Verdict: PARTIAL — a deterministic band is published, but it grades the farm's balance sheet, not an advisor.**

## Documented intent

- `lat.md/engine-support.md#Advisories and evidence` (lines 23–25): `standingRating` grades standing; "poor when cash is below −200,000 cents or debt exceeds the operating line, watch on negative cash or any debt, good otherwise"; both helpers "write no state or post a settlement — they are read models for `get_advice` and `get_standing`".
- `lat.md/information-programs.md#Advice and rumours` (lines 11–15): advice trust is described as source accuracy (0.55–0.9), bias (0.01–0.2), conflict-of-interest discount and rumour reliability bands — not as a farm-credit band.
- `lat.md/community-welfare.md#Counterparty reputation` (lines 39–47): per-counterparty scores and bands are the trust signal that prices prices/terms.
- Lens intent: a *published advisor standing band* earned by observable advisor behavior.

## Source reality (source-verified)

`src/farmbench/engine/advisories.ts#standingRating` (38–51):

- Input is `{cashCents, debtCents, operatingLineCents}` only.
- `poor` if `cashCents < -200_000 || debtCents > operatingLineCents`; `watch` if `cashCents < 0 || debtCents > 0`; otherwise `good`.
- Returns `StandingReport {standing, cashCents, debtCents, operatingLineCents}` (13–18).
- `StandingBand = 'good' | 'watch' | 'poor'` (10); `STANDING_SEVERITY` (59–63) orders them.

There is no advisor/source id, no persisted score, no outcome history and no behavior input. The band is a pure function of `state.finance`, which the agent already sees through `get_finance` (`observe.ts:627–633`).

## Live-caller chain (including callers)

- `standingRating` ← `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` → `get_advice.invoke`, call at **line 379**.
- `standingRating` ← `src/farmbench/tools/registry/observe.ts#observeToolEntries` → `get_standing.invoke`, call at **line 1423** (tool description at 1421 claims "Return counterparty standing").
- `standingRating` ← `advisorAdvice` internally at `advisories.ts:75`.
- Published (not settling) via `src/farmbench/public/engine-core.ts:8`, `src/farmbench/public/engine.ts:847`, `api-manifest.json:1014`.

## What works

- Deterministic, published thresholds; no hidden truth; recomputed every read from settled state (`engine-support.md:25`).
- Band reaches two public tools (`get_advice`, `get_standing`) and is displayable by the UI `StandingChip` (`journal-panel.tsx:497–510`).

## What is broken or missing for an AI agent

- No advisor identity: the agent cannot ask "what is this advisor's standing?" nor vary it; only its own cash/debt/line move the band.
- `get_standing`'s description mislabels a farm-credit band as counterparty standing while also returning an unrelated `reputationReport` and `communityReport` (`observe.ts:1436–1437`).
- The doc's own admission ("write no state or post a settlement"; "None of these helpers decides field work", `engine-support.md:9`) contradicts the lens's promise of a live trust signal.

## How to fix

1. Add a persisted per-advisor record (`advisorStanding: Record<sourceId, {score, band, lastOutcomeYear, lastOutcomeDay}>`) in `src/farmbench/engine/state/types.ts`, updated from settled advice outcomes in `market-advice.ts#advanceDeliveredAdvice`, and use it as the band input to `advisorAdvice`. **Or**
2. Keep the farm band but rename to `farm_standing`, correct `get_standing`'s description, and document that advisor trust lives in `PUBLISHED_ADVICE_SOURCES`/`adviceQualityMultiplier` (`lat.md/information-programs.md#Advice and rumours`).

See [F2](../findings-and-fixes.md#f2--medium-no-advisor-specific-standing-the-band-is-the-farms-credit-posture-and-is-mislabelled).
