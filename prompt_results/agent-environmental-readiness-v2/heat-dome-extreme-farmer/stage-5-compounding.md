# Stage 5 — Compounding

**Verdict: Not causal for crops.**

## Design intent

`lat.md/events-markets#Markets and risks#Events` expects compound interaction with overlapping events.

## Traced caller chain

`compoundEventFactor` (`events.ts:825`) stamped at `:423-427`; consumers `eventSeverityMagnitude`/`eventLossCents` (`events-breadth.ts:126-135`).

## What works (evidence)

- [source-verified] Compound stamping and a bounded factor exist.

## What is broken or missing for an AI agent (evidence)

- [source-verified] Agronomy reads `isEventActive`/`activeEventSeverity` without the factor; ceilings `EVENT_MAGNITUDE_CEILING=1.5` vs compound cap 2 inconsistent.

## How to fix

- Pass `compoundFactor` into the crop stress path; align the two ceilings in one published band.
