# Stage 2 — Advice shaping

Does `advisorAdvice` weight advice by standing without exposing hidden truth?

## Live caller chain

`engine/advisories.ts#advisorAdvice` is called by the free-guidance branch of `get_advice`:

`tools/registry/info-advice.ts#infoAdviceToolEntries` → handler
(`info-advice.ts:273`) → `standingRating(...)` (`378-382`) → `advisorAdvice({cashCents,
fieldCount, standing})` (`383-388`) → payload fields `advice`, `lines`, `standing`,
`appliedWeighting` (`389-405`).

It is also re-exported publicly (`public/engine.ts:275`). So the prompt's suspicion that it
has "no non-test caller" is false: it has one live tool caller.

## What "weighting" does

`STANDING_WEIGHT = {good: 1, watch: 1.25, poor: 1.5}` (`advisories.ts:53-57`) is used only
in the qualifier sentence:

- good: "normal credit terms apply";
- watch: "confirm credit headroom before committing cash";
- poor: "prioritize repayment and tighten discretionary spend";
- each interpolates `weight.toFixed(2)` (`advisories.ts:85-91`).

The returned `standingWeight` is copied into the payload as `appliedWeighting`
(`info-advice.ts:392`). No numeric advice value, source accuracy, error band, recommendation
set or price is multiplied by the weight. The other advice lines come from `cashBand`
alone (`advisories.ts:92-105`).

## Truth

`advisorAdvice` reads only cash, field count, debt/line and an optional standing band. It
never reads hidden `truth` and its output contains none.

## Finding

The "weighting" is a label formatted into prose. An agent reading `appliedWeighting` cannot
act on it differently from a label. See A1 in findings-and-fixes.md.

**Runtime not re-probed.**
