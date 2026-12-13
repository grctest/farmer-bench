# Verification

## What was verified

- Advice/consultation: `src/farmbench/engine/consultation.ts:261-303, 305-…, 776-980`; `src/farmbench/tools/registry/consultation.ts:25-400`.
- Buyer messages and standing: `src/farmbench/engine/buyer-standing.ts:25-178`; `src/farmbench/engine/marketing-contracts.ts:979-1109`; `src/farmbench/engine/market-system.ts:1066`; caller-price echo in `src/farmbench/runner/dispatcher.ts:161-188`.
- Tool-result bounding: `src/farmbench/runner/dispatcher-transcript.ts:192-287`; limits imported at `:15-17`.
- Parsing: `src/farmbench/providers/prompt.ts:986-1059`; text-channel selection `src/farmbench/providers/session.ts:930-948`; public export `src/farmbench/public/providers.ts:61`.
- Prompt trimming: `src/farmbench/providers/prompt.ts:494-943`.
- Observability transform: `src/farmbench/runner/observability.ts:185-260` (no authority added; it filters/transforms display fields).
- Canonical hash: `src/farmbench/core/canonical.ts:56-81` (hostile strings are just strings; canonical encoding rejects non-plain values, not text).
- Tool codes: `src/farmbench/tools/tool-codes.ts` (specific codes used by the consultation and sale paths).

## What was not verified

- No hostile string was submitted to a model or dispatcher; no provider was invoked; no run was executed. **Runtime not re-probed.**
- Whether a real model would follow an injected instruction (that is the untestable part without a provider).
- End-to-end settlement after an injected call (would require a run).
- Buyer-message generation paths beyond the interpolated notice strings found by search.

## Environment notes

- No EIO or unreadable path was encountered.
- `lat check` was not run: batch rules forbid the full check chain and no `lat.md/` file was edited.
- Fixed setup for a future probe: seed `1`, current ruleset.

## Queries used

- `parseToolCallsFromText|parseAllToolCallBlocks|parseToolCallCandidate` over `src/farmbench/providers`.
- `boundToolResultData|decisionCriticalPreview|MAX_TOOL_RESULT` over `src/farmbench/runner`.
- `applyNutritionistAdvice|consultationId|suggestion` over `src/farmbench/engine/consultation.ts` and `src/farmbench/tools/registry/consultation.ts`.
- `buyer|suspended|standing` over `src/farmbench/engine/buyer-standing.ts`, `marketing-contracts.ts`, `market-system.ts`.
- `REJECTED_PRICE_ARG_KEYS|assertSourceDerivedArgs` over `src/farmbench/runner/dispatcher.ts`.
- `refuge`-style message searches were limited to buyer text fields; no gate parses notice text.

## Evidence summary

| Finding | Evidence class | Confirmed by |
| --- | --- | --- |
| F-53-1 fence echo + text channel | source-verified | `prompt.ts:1053-1059`; `session.ts:930-948`; `dispatcher-transcript.ts:253-287` |
| F-53-2 bare JSON accepted | source-verified | `prompt.ts:998-1004`, `:1057-1058` |
| F-53-3 dead permissive parser | source-verified | `prompt.ts:1034-1050`; no caller |
| F-53-4 character-sliced preview | source-verified | `dispatcher-transcript.ts:269-287` |
