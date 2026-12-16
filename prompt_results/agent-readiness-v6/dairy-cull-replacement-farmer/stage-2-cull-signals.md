# Stage 2 — Cull signals

Verdict: **fully functional**
Evidence: source-verified.

## Question
Is the cull class/weight/condition value state-derived, and can a caller label only worsen the quote?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/livestock-breeding.ts#cullValueCents` (90, condition factor 0.6..1.0), `#defaultCullPriceCentsPerHead` (148), `#DEFAULT_CULL_WEIGHT_KG` (116); `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` (1487, SCC thousands conversion, yield only in lactation); `src/farmbench/engine/livestock-ration.ts#cullPriceCurve` (1421); `src/farmbench/engine/dairy-operations.ts#shouldDryOff` (1109) |
| Tool quote | `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` (2575) for `manage_livestock action:sell`; used at 2746
| Caller inputs | price keys are in the ignored/echoed set; a caller-declared class/lateness can only worsen, never upgrade, the quote (source: quote derives from herd state)
| Persisted state | herd weight, condition, SCC, lactation
| Observation | cull class/value readout
| Ledger/NAV | quote only until sale
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
