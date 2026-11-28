# Stage 2 — Stage tracking

**Verdict: Functional.**

## Design intent

`lat.md/season-workflows.md` expects GDD-driven stages to reach flowering.

## Traced caller chain

`gddForDay` → `stageForGdd` (`phenology.ts:433-447`) → `stand.stage === flowering` → heat application.

## What works (evidence)

- [source-verified] `stageForGdd` identifies a `flowering` band (`phenology.ts:443-444`); stands progress nightly.

## What is broken or missing for an AI agent (evidence)

- [source-verified] Rule stages `VT_R1`/`R1_R2`/`anthesis` (`timing-curves.ts:595-653`) differ from machine stage `flowering` (`phenology.ts:113-122`).

## How to fix

- Normalize rules on `flowering`, keeping aliases as presentation only.
