# Stage 7 — Decision effect

Does the fresher, tighter reading change a work order or settled outcome?

## Evidence matrix

| Path | Effect | Evidence |
| --- | --- | --- |
| Price signal → spot sale | Yes, bounded by cap | `adviceSaleDecision` `src/farmbench/engine/market-advice.ts:475-498`; `adviceSalePriceMultiplier` `:513-519`
| Lag reduction → earlier decision-usable signal | Yes | `dueAt` `market-advice.ts:330-331`; `decisionUsableAt` `info-advice.ts:751-753`
| Weather advice → work-order gate | Via staged weather signal | `info-advice.ts:664-678`; described at `:272`
| Scouting subscription → field work | Yes | `field-work.ts:830-840`
| Standing effect | None | `standingEffect: 'none'` `info-advice.ts:744`

## Trace

- Tool/schema: `get_advice` `signalRef` path (`info-advice.ts:302-343`).
- Handler: only persisted signals resolve; a caller value cannot reach settlement (`market-advice.ts:480-497`).
- Scheduler/Night caller: `advanceAdviceNight`.
- Observation/alert: signal echoes `capBps`, `standingEffect`.
- Evidence class: source-verified.

Verdict: Stage functional. The fresher signal is a real, bounded decision input.
