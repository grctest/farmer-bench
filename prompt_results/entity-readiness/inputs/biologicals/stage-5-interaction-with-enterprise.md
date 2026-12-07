# Stage 5 — Interaction with the enterprise

Goal: effects reach yield/quality from persisted truth.

## Evidence matrix

| Effect | Symbol (file:line) | Evidence |
|---|---|---|
| Uptake → quality | `agronomy.ts:1762` | source-verified |
| Water factor (0 for both biologicals) | `agronomy.ts:2004-2009`; `soil-amendments.ts:52`, `:61` | source-verified |
| N credit (0 for both) | `crop-nutrients.ts:42-59`; `soil-amendments.ts:53`, `:62` | source-verified |
| Persisted-truth reads | `soil-amendments.ts:478-519` | source-verified |
| Stand-development authority | `phenology.ts#stageForStandGdd` (per prompt note) | historical (not re-read) |

## Trace

Both biologicals act only through `amendmentUptakeFactor`, which multiplies the agronomy quality product while `isActiveAmendment` holds. They carry no water-holding or N-credit effect.

## Assessment

The uptake effect is live and read from persisted records, but for these two inputs it is the *only* channel and it is time-boxed to 60/120 days. Stage verdict: **partially functional**.
