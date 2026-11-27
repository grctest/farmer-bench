# Stage 7 — Observation rebuild

## Question

Does `buildObservation` reflect deadline/lock state after each call?

## Intended contract (docs)

`lat.md/tools.md#Observations` (line 21-25): "The provider loop rebuilds this view per round" and the view projects "alerts, deadlines, notices ... and the previous-day result". `lat.md/runner-internals.md#Observation and result caching` (lines 67-71): `cachedObservation` reuses one view per state/options pair with bounded eviction. `lat.md/simulation.md#Absolute day and horizons` (lines 31-35) says horizons and deadlines rely on absolute-day conversion.

## What works

- The view is rebuilt against current state. In the `--seed 1` year probe, 10 sampled observations after `end_phase`/`end_day` calls showed deadlines tracking the clock: the `insurance:rma:dec10_cutoff` `daysUntil` fell 343 → 342 → 318 → 257 → 218 → 93 and reset to 343 after the year rolled; eight distinct deadline kinds appeared across the year (`lease_rent`, `compliance_filing`, `labour_filing`, `insurance_claim_cutoff`, `safety_inspection`, `estimated_tax_payment`, `lease_notice`, `lease_renewal`). Eight of ten samples carried at least one deadline.
- The rebuild is cache-safe: `cachedObservation` keys by state identity/options (`observe.ts:102`), and the probe's post-advance samples (new state objects) produced new `daysUntil` values, so stale identity did not leak.
- Per-call envelope data also refreshes phase/rounds/NAV (`dispatcher.ts#envelope:587-619`), giving the agent a consistent frame with each result.

## What is broken or missing for an AI agent

- **No lock field is ever rebuilt.** `withLockField: 0` across all 10 observations; `buildObservation`'s returned object (`observe.ts:1965-2105`) has `deadlines` but no `locks`, `failureCounts`, or `lockedUntilPhase`. Locks are session state, not farm state, so `buildObservation` cannot see them — the fix must pass session context (stage 1/F3).
- **Reflection samples do not rebuild at all.** At ticks 4 and 1460 the agent was in the reflection window and `get_observation` returned `PHASE_NOT_ALLOWED` (`obsOk:false`); the state had advanced but the agent received no observation. Deadline visibility therefore pauses once per day even though the clock keeps moving.
- Some samples legitimately have zero deadlines (e.g. day 2 morning before obligations are re-booked), which is correct but means the agent cannot assume a non-empty slice.

## Fix

1. Extend `observationWithSessionContext` (`src/farmbench/runner/dispatcher-transcript.ts:41-69`) with a `locks` projection sourced from `session.failureCounts`/`lockedCalls`, including the computed `lockedUntilPhase`, so it is rebuilt per call alongside deadlines.
2. Permit `get_observation` during reflection (filter at `dispatcher.ts:494` is unnecessary for a read-only, budget-exempt tool), or emit the next-day observation as part of the reflection prompt.
3. Add a `--seed 1` test that a lock raised in one phase is visible in the following observation and disappears after `end_phase`.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:895`, `:1731-1761`, `:1965-2105`, `#cachedObservation:102`; `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext:41-69`; `src/farmbench/runner/dispatcher.ts#envelope:587-619`, `:494`; probes `probe-year.final.out` (`samples`, `summary`), `probe-orientation.final.out` (`lockFieldsInObservation`).
