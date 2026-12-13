# Stage 8 - Evidence and settlement

Verdict: **partial**. The resolution path is deterministic and bounded in
source, but there is no automated evidence that no path reveals hidden truth,
and the fixed-seed 365-day year was **not re-probed** in this batch.

## What the stage promises

A fixed-seed 365-day year should produce observable evidence that no path
reveals hidden truth, or the guard is leaky.

## What the code shows

- Determinism: every advice draw is a stateless hash of seed, stream, day,
  phase coordinate and index (`src/farmbench/core/rng.ts#uniform`, 96-120), so
  replay is deterministic; the same property is what makes the leak in AD-01
  possible.
- Boundedness: `MAX_ADVICE_READS` = 16 (`src/farmbench/engine/info-state.ts:205`),
  `MAX_PENDING_ADVICE` = 24 (`src/farmbench/engine/market-advice.ts:56`),
  `MAX_DELIVERED_ADVICE_SIGNALS` = 24 (58). Old reads are evicted (info-state.ts:229-237).
- Expiry: `ADVICE_FRESHNESS_DAYS` = 3 (info-advice.ts:71); signals expire after
  `ADVICE_SIGNAL_FRESHNESS_DAYS` = 3 (market-advice.ts:60) and are refused when
  stale (488-511).
- Existing test coverage of the band only checks fidelity scaling:
  `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts:375-379`
  asserts the band shrinks by `MIN_ADVICE_ERROR_BAND_MULTIPLIER`. No test
  asserts non-reconstructibility from public inputs, and no test pins the seed
  secrecy assumption.

## What is missing for an AI agent

- No regression test that reconstructs truth from `value` + public run config
  and fails today (it would succeed; see AD-01).
- No assertion that `get_run_config` cannot expose the advice draw inputs.
- A 365-day evidence run is not re-probed here by batch rule; the source-level
  conclusion stands on the caller chain in stage 5.

## Suggested evidence (for a future, authorized run)

For a fixed seed: call `get_run_config`, `get_advice` for each source/topic at a
known day/phase, recompute `uniform` and `noise`, solve for `truth`, and compare
with the market/field value observed through public tools. The expected result
today is an exact match, i.e. a demonstrated leak.

Runtime: **not re-probed**.
