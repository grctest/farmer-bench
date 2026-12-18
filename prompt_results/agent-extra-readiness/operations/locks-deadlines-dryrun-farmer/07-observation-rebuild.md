# Stage 7 — Observation rebuild (`buildObservation`)

**Question:** does `buildObservation` reflect deadline/lock state after each call?

**Answer: deadlines yes (typed, settlement-backed, rebuilt per observation); locks only via a
dispatcher-added field on the `get_observation` tool result, not from `buildObservation` itself
and not in the provider prompt.**

## Deadline state is rebuilt and decision-relevant (working)

`src/farmbench/engine/observe.ts#buildObservation`:

- `DeadlineObservation` (`:2071–2093`) is the typed contract; `buildObservation` publishes
  `deadlines: publishedDeadlines` (`:4688`) with `publishedDeadlines = [...deadlines,
  ...forcedDeadline]` (`:4287–4310`). `forcedWindowDeadline` comes from `engine/scoring.ts` and
  its enabling tool is validated by `validateRegisteredToolReference` (`:4292–4302`).
- Every published deadline id enters `settlementBasis.persistedIds` (`:4308–4310`, `:4693–4696`),
  so deadlines are persisted settlement inputs, not advisory projections; advisory/forecast ids
  are kept disjoint (`:4690–4699`).
- `observationDelta` includes `deadlines` changes (`:4776`), so a rebuilt view after each call
  can show newly due or cleared deadlines. `lat.md/tools.md#Observations` (`:27–33`) corroborates
  the 60-day state-backed horizon and advice-expiry alerts.
- The provider loop rebuilds this through `cachedObservation` with a bounded, state-identity-keyed
  cache and a key covering rounds/transcript (`runner-internals.md:87–93`), then
  `applyObservability` (`providers/prompt.ts:523–543`).

## Lock state attach path

`buildObservation` itself has no lock field (grep confirms). Locks reach the agent only when it
calls `get_observation`: dispatcher `dispatcher.ts:1644–1649` calls
`withObservationRounds(data, sessionOperatorTelemetry(session), phase)`;
`tool-codes.ts#withObservationRounds` (`:110–132`) adds `phaseLocks` (`PhaseLockView[]`,
`:102–108`) alongside `rounds`. `applyObservability` spreads all keys, so `phaseLocks` survive
projection. The provider prompt path (`providers/prompt.ts:523–543`) passes `rounds` but never
calls `withObservationRounds`, so `phaseLocks` are absent from the always-present prompt.
This is **F1 [Medium]** (see stage 1).

Committed test inventory: `tests/unit/runner/dry-run-safety.test.ts` (immutability),
`m6-hardening.test.ts:20–26` and `dispatcher.test.ts:899–914` (lock firing). No committed test
asserts that `phaseLocks` reach `get_observation` or diffs observation deadlines — **F8 [Low]**.

**Evidence:** source-verified (`observe.ts:2071–2093,4287–4310,4688,4693–4699,4776`,
`dispatcher.ts:1644–1649`, `tool-codes.ts:102–132`, `providers/prompt.ts:523–543`);
committed-artifact for tests. No runtime probe run.
