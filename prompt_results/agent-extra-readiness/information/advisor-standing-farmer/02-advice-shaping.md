# Stage 2 — Advice shaping

Does `advisorAdvice` weight advice by that standing without exposing hidden truth?

## What works

- `advisorAdvice` (`src/farmbench/engine/advisories.ts:52-71`) derives two to three advisory lines from a `cashBand` (`cash < -200_000` short, `<0` tight, else clear). Its return shape is `{lines, cashCents, fieldCount}` — no `truth` field. **[source-verified]**
- Its live caller is `src/farmbench/tools/registry/info-advice.ts#get_advice:331-349` when `sourceId` is empty; the advice payload includes `advice`, `lines`, `cashCents`, `fieldCount`, `expiresAt`, `sources`, `adviceReads`, `enablingTool`. **[source-verified]**

## What is broken / missing

- **No standing input.** `advisorAdvice`'s parameter type is `{cashCents, fieldCount}` (lines 52-55); it does not accept or read `standingRating`, `debtCents` or `operatingLineCents`. Changing a standing band (e.g. raising debt above the line) cannot change the advice lines. **[source-verified]**

## Fix

Add `standing: StandingBand` to `advisorAdvice`'s input and produce a weighting/qualifier (e.g. tighten recommended spend when `poor`), passing `standingRating(...).standing` from `get_advice`.
