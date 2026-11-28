# Stage 3 — Deficit formation

**Verdict: LIVE in code, dormant on seed "1".**

## Design intent

`lat.md/land-water.md` expects dry spells to accumulate an ET deficit relative to crop demand at each stage.

## Traced caller chain

`isEventActive(state.events,"drought",tick)` (`agronomy.ts:792`) → `et0Mm × 1.5` (`:1437`) and rain suppression (`:908,1042,1095`).

## What works (evidence)

- [source-verified] When a drought event is active, ET potential is ×1.5 and local rain zeroed (`agronomy.ts:792,1437`).

## What is broken or missing for an AI agent (evidence)

- [runtime-probed] 0 drought triggers on seed "1" over 365×4 draws (p=0.12); branches unreachable in the example year.
- [source-verified] `droughtActiveForState` (`events.ts:117-125`) reaches only observation forage factors, not the crop ET path which still uses `isEventActive`.

## How to fix

- Add a seeded drought scenario/arming tool, or route the crop ET path through `droughtActiveForState`; assert it is true on the audit seed.
