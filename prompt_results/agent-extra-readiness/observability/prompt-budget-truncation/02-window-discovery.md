# 2. Window discovery — explicit, model-derived, or 12k fallback

**Verdict: PARTIAL**

## Evidence

- `src/farmbench/providers/session.ts:241-293` — explicit `maxObservationChars` wins; then `contextTokens * CHARS_PER_TOKEN`; then 12,000.
- `session.ts:275-286` — a thrown listing is marked `degraded:true`; an empty/mismatched listing is `degraded:false` (PB-02).
- `session.ts:346-350` — usable window floored at `MIN_USABLE_PROMPT_CHARS = 4000`.

## What works

- The `source` field distinguishes `explicit`, `model-context:<n>`, `default` and `fallback:list-error`.

## What is broken or missing for an AI agent

- Silent degradation on an empty listing.

## Fix

- Apply PB-02.

