# Stage 3 - Introductions

## What works (source-verified)

- `predationIntroductionMultiplier(herd)` scales disease introduction risk from herd state (consumed by the Night disease hazard at `livestock-tick.ts` line 1155 alongside the hygiene multiplier).
- The `fox_raid` event is read in the livestock system (`livestock.ts` line 385) and applies a ranging fox take share per Night (confined pens are safe, proofing holds) - `livestock-tick.ts` lines 738-778.
- Wildlife events (`wildlife`, predation controls) and disease introductions are separate event paths.

## Gaps for an agent

- The introduction multiplier is a herd-level number with no breakdown of which factor raised it (hygiene, neighbours, wildlife), so the agent cannot choose the right remedy (Low).
- The fox raid take share is a provisional engine constant not published in the guide (Low).

## Verdict

**Functional**: introductions and raids are live hazards.
