# Stage 1 — Stance contract

Question: does `stancePromptLine` render a conduct label only, leaving the rules identical for every run?

## What works

- `src/farmbench/runner/stance.ts#stancePromptLine` returns ``Conduct stance (<stance>, label only; the same rules apply to every run): <directive>`` and `null` for `none`/undefined, so the default prompt fingerprint is unchanged (source-verified, lines 59–68).
- `STANCES` is a closed 11-value list with `isStance` narrowing; `STANCE_DIRECTIVES` covers every non-`none` value.
- Nothing in the directive grants a capability; it is text.

## What is broken or missing

- `custom` renders "Follow the operator-supplied conduct guidance for this run", but no custom-guidance argument exists anywhere (`buildDayPrompt`, `ProviderDayOptions`, scenario library), so the stance is empty by construction (F3).

## Evidence

- Source-verified: `stance.ts` whole file; grep for `customStance|stanceGuidance|stanceDirective` returns nothing.
