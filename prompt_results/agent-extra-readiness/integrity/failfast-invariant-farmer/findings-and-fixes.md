# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: the full hub is skipped on M/A/E ticks by default

- Where: `src/farmbench/engine/facade.ts#endPhase` computes `validate = run.validateAlways || clock.phase === 'night'` (lines ~330–335) and forwards it to `src/farmbench/engine/tick.ts#runTick`, which only calls `assertStateInvariants` when `validate` is true (line ~117). In a season, `validateAlways` is false unless `FARMBENCH_VALIDATE=always`.
- Why it matters: a tick system that corrupts state on a M/A/E phase is only detected at the next tool commit or Night close, so the "fail fast at the phase boundary" guarantee holds once per day, not per phase. The docs state this cadence deliberately, so the finding is the residual risk, not a wiring bug.
- Fix: run the cheap cross-cutting subset on every tick (the docs already distinguish summary invariants in `tick.ts`), or make the full hub the default and opt out only in performance runs; publish the cadence on the observation.

## F2 — LOW: typed canonical-envelope helpers are dead in production

- Where: `src/farmbench/engine/state/canonical.ts#toCanonical` / `#parseCanonicalEnvelope` / `#encodeCanonical` / `#hashCanonical` / `#roundTripCanonical`; the only callers are `src/farmbench/engine/state/model-canonical.ts`, whose callers are in `tests/property/engine/state-canonical.test.ts` (grep).
- Why it matters: the prompt suggests envelopes are built at boundaries, but the boundary uses `canonicalStringify` + `sha256HexUtf8` (see `snapshot-storage.ts#writeSnapshotImpl`). The helpers are documented as opt-in, so this is dead surface rather than a broken guarantee.
- Fix: either delete them and the model-canonical wrapper, or adopt them in the persisted-read path where a typed envelope would add error attribution.

## F3 — LOW: effects batch validates only after all effects

- Where: `src/farmbench/engine/effects.ts#applyEffects` (line 115) calls `assertStateInvariants(current)` once after applying the ordered effect list.
- Why it matters: an intermediate state can be unbalanced; a later effect that depends on a balance read could observe an invalid intermediate. The final commit is guarded.
- Fix: if any effect reads balances mid-batch, validate or recompute after each `post`; otherwise document the single-shot contract on the type.

## F4 — LOW: no committed corruption-rejection evidence per boundary
- Where: the hub's rejection paths are covered by unit/property tests but no committed artefact records a rejected mutation at each boundary (committed-artifact; `lat.md/testing.md`).
- Fix: add a small scripted probe that attempts one invalid commit at each boundary (tool, Night, persisted read) and records the error codes.

## Verdict

The funnel is live and fail-fast at tool commits, Night close, run lifecycle and persisted reads; the canonical-envelope stage is dead code and the mid-day cadence is the only real gap in the "every mutation boundary" claim.
