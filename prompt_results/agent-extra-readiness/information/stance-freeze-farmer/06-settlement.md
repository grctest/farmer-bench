# Stage 6 — Settlement

Do cash, NAV and outcomes match across every stance run?

**Yes for identical actions.** Stance is not an input to the simulation:

- It is absent from `FarmState` (`runProvenanceFromState` covers difficulty,
  observability, perturbation only), so `scoreFarmRun` and the NAV helpers cannot see it.
- `season/attempt.ts` passes `stance` to provider day options and to
  `buildResultProvenance`, not to `createRun`/`endPhase`; the terminal state and score come
  from the same run regardless of label.
- `deriveConductProfile` is computed after settlement from the settled state and is attached
  beside the score, not inside it (`season/attempt.ts:588-596`;
  `runner/conduct.ts:367-437`, whose header says "no mutation, no RNG draw, no host time,
  and no effect on NAV").

Unlike observability, stance is not even persisted into `runConfig`, so two runs with
different stances but the same seed and actions have identical canonical state, not merely
equivalent outcome state.

## Economic result

No cash/NAV claim is made for this lens: with a model in the loop, different stances can
lead the agent to different actions and therefore different outcomes; the freeze guarantee
is only that the *rules and settlement* are stance-independent. **Runtime not re-probed**;
no season was executed.

## Provenance note

The stance is recorded in the result record but not in the persisted state or run
manifest (`runner/results.ts:551`, `578`; `persistence/run-manifest.ts:17-27`), so a
settlement verifier reading only state cannot tell which stance produced it. That is a
provenance gap, not a settlement difference.
