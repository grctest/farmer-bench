# 4. Overflow detection — estimatedChars vs maxPromptChars

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/providers.md#Session loop` — the usable window is floored at 4,000 chars; `context_overflow` is reported only when even the floor cannot hold the critical payload.

## Evidence

- **source-verified** — `src/farmbench/providers/prompt.ts:470-473` computes `maxPromptChars = max(0, maxObservationChars - toolSchemaChars - outputReserveChars)`; line 648 sets `estimatedChars = prompt.length`; line 657 sets `overflow = estimatedChars > maxPromptChars && !truncated`.
- **source-verified** — `src/farmbench/providers/session.ts:540-585` consumes `window.overflow` to record a `context_overflow` failure class.

## What works

Overflow is detected from the final prompt length and reported distinctly from a successful floor truncation.

## What is broken / missing

No overflow-detection defect. Note that `overflow` is false when `truncated` is true even if the floored prompt still exceeds the cap — by design, since the floor is an explicit operator setting.

## Fix

None for this stage.
