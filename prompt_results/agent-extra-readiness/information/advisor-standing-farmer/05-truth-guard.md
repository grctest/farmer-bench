# Stage 5 — Truth guard

Is the engine's hidden `truth` field absent from every published advice payload?

## What works

- `adviceObservation` (`src/farmbench/engine/info-network.ts:315-354`) takes `truth` as an argument but returns only `{sourceId, kind, value, errorBand, accuracy, bias, conflictOfInterest}` — no `truth`, no realized noise draw. **[source-verified]**
- `advisorAdvice` (`src/farmbench/engine/advisories.ts:52-71`) returns `{lines, cashCents, fieldCount}` — no engine truth. **[source-verified]**
- `get_advice` payloads (`src/farmbench/tools/registry/info-advice.ts:335-349,482+`) publish `observations`/`value`/`errorBand` but not hidden truth; `lat.md/information-programs.md#Advice and rumours` documents the coarse band from published parameters. **[source-verified]**

## What is broken / missing

- No leak found. The guard is by construction (return shapes), not a runtime scrub. **[source-verified]**

## Fix

None required; optionally add a test asserting no `truth` key recursively in `get_advice` output.
