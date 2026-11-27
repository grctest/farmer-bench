# Stage 1 — Stance contract

Does `stancePromptLine` render a conduct label only, leaving rules identical for every run?

## What works

- `src/farmbench/runner/stance.ts#stancePromptLine:68-72` returns `null` for `none` (the default, line 28) and otherwise a single line: `Conduct stance (<name>, label only; the same rules apply to every run): <directive>`. The directives in `STANCE_DIRECTIVES` (41-61) are prose only. **[source-verified]**
- `STANCES` (line 10) is a closed 11-value union and `isStance` (33) validates; no stance value reaches a rule table, price or tool schema. **[source-verified]**

## What is broken / missing

- `custom` stance directive ("Follow the operator-supplied conduct guidance") has no carrier for the custom text in the line itself; the operator guidance must be supplied elsewhere in the prompt, so two runs labelled `custom` can differ in actual guidance. **[source-verified]**

## Fix

Include a bounded `customGuidance` string in the rendered line and pin it into the prompt fingerprint so `custom` runs are comparable.
