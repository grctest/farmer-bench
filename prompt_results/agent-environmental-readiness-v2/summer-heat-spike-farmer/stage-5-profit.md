# Stage 5 — Profit

A fixed-seed spike-year loss versus a no-spike counterfactual seed was not run; **source-verified** for the mechanism, **not runtime-probed** for any seed.

## Trace

- The loss channels are source-live: flowering heat factor → yield/grade (stage 3), heat intake/health penalty and worker injury multiplier (stage 4), all settling into lots and `scoring.ts#computeNav:757-760`.
- Counterfactual design is possible in principle (`weatherForRunDay` takes a seed; `climateRegimeForYear` at `weather.ts:851` is seed/year driven), but the prompt §2 forbids a dispatcher probe without operator authorization and §5 forbids changing constants to ease the audit.
- No committed artifact is treated as proof of today's behavior.

## Verdict

**Not established.** Technical support for the spike→yield/health→NAV chain is present in source; economic loss magnitude is unverified. Per prompt §2 no seed/ruleset/horizon runtime claim is made. Fix: H-F1 closes the observation gap; a counterfactual needs an authorized probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Spike year settles a real loss; no dedicated counterfactual lens beyond the committed baseline
