# Stage 2 — Advice shaping

**Question:** does `advisorAdvice` weight advice by the standing band without exposing hidden truth?

**Verdict: BROKEN for the lens — a weight is computed, but it only selects qualifier prose.**

## Documented intent

- `lat.md/information-programs.md#Advice and rumours` (13–15): individual advice is shaped by `adviceSource`, `adviceObservation`, `adviceConflictDiscount`, `adviceQualityMultiplier`; the published form omits hidden `truth`; precision improves with sensors/subscriptions and knowledge flags.
- `lat.md/engine-support.md#Advisories and evidence` (25): `advisorAdvice` "uses the same threshold to split short/tight/clear cash into two concrete lines" — i.e. read-only cash guidance.

## Source reality (source-verified)

`src/farmbench/engine/advisories.ts#advisorAdvice` (66–113):

1. `band = cashBand(state.cashCents)` (74; thresholds at 30–34: `short` < −200,000, `tight` < 0, `clear` ≥ 0).
2. `derived = standingRating({...}).standing` (75–79); `standing` is the more severe of `state.standing` and `derived` via `STANDING_SEVERITY` (80–84).
3. `weight = STANDING_WEIGHT[standing]` (85; 53–57: good 1, watch 1.25, poor 1.5).
4. `qualifier` (86–91) is the **only** place weight appears: a sentence containing `weight.toFixed(2)`.
5. `lines` (92–105) are two cash-based sentences plus `qualifier`; they do not depend on `weight`.
6. Returns `AdvisorReport {lines, cashCents, fieldCount, standing, standingWeight: weight}` (106–112).

Paid-advice fidelity in `src/farmbench/tools/registry/info-advice.ts` (560–603) uses `sensorMultiplier * subscriptionMultiplier * adviceQualityMultiplier(source.id) * adjustedRiskRate(1, knowledgeFlags)` — **standing/weight is not a factor**. `adviceQualityMultiplier` (`info-network.ts:490–494`) folds `adviceBiasScore` and `adviceConflictDiscount`, not the band.

## Live-caller chain (including callers)

- `advisorAdvice` ← `get_advice.invoke` at `src/farmbench/tools/registry/info-advice.ts:384`; free-advice payload uses `report.lines.join(' ')` at 394 and echoes `standingWeight` as `appliedWeighting` at 399; paid payload echoes it again at 735.
- No other live caller. `advisorAdvice` is also published (`public/engine-core.ts:8`, `engine.ts:276`, `api-manifest.json:269`).

## What works

- The band is derived deterministically and the numeric weight is returned; the qualifier text varies with the band (1.00 / 1.25 / 1.50).
- No hidden truth enters the free guidance lines (they discuss cash, fields, credit).

## What is broken or missing for an AI agent

- Changing the band does not change any advice **content**, threshold, confidence band, or decision term — only one sentence and an echoed number.
- An agent cannot consume the weighting: there is no tool that takes `adviceReadId`/`appliedWeighting` and acts on it.
- The doc's own "read models only" stance (`engine-support.md:9,25`) means the benchmark does not deliver a live weighted signal under this lens.

## How to fix

Apply `weight` to a numeric decision term inside `advisorAdvice` (e.g. an advice-led rate/price cap, spray/frost threshold, or order priority), return it on the decision, and wire a consuming tool. Alternatively rename `standingWeight`→`standingQualifier` and remove the "weighting" claim from `get_advice`'s description (`info-advice.ts:273`).

See [F1](../findings-and-fixes.md#f1--high-standing-weight-never-changes-advice-a-decision-or-a-settlement).
