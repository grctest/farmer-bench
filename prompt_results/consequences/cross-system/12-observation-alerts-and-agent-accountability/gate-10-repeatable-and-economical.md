# Gate 10 — Repeatable and economical

**Verdict: Partially functional / not runtime-verified (source-verified).** Disclosure is deterministic from seeded draws and state, guard paths fail safely, and support-cost telemetry is separate from economics. Repeatability was not exercised because no fixed-seed probe was run.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`; prompt build per phase/round; validity/release reports via the `validity` CLI |
| Registration/availability predicate | `providerVisibleTools`; `availableToolsForState` |
| Handler | `observe.ts#buildObservation` (seeded via `options.seed`); `runner/observability.ts#applyObservability` (seeded by `options.seed`) |
| Engine mutation | None |
| Scheduler/Night caller | `engine/tick.ts` |
| Persisted state | `state.runConfig.weatherSeed`, `state.clock`, `state.forecast` |
| Observation/alert | `buildObservation` and `applyObservability` are pure functions of state + seed; `seat`-derived alert ids and `cachedObservation` cache key include seed and system names |
| Recovery action | Idempotent by key + callId (Gate 7) |
| Buyer/disposal gate | Deterministic from persisted state |
| Ledger/NAV settlement | `navSnapshot` cache verified against `stateHash` when enabled |
| Exact source symbol | `observe.ts#buildObservation`, `runner/observability.ts#observabilityReportKey`, `validity/capabilities.ts#capabilityEnforcementReport`, `validity/disclosure.ts#promptParityGate` |
| Evidence class | source-verified (no runtime probe) |

## Supporting checks

- `observabilityReportKey` hashes a fixed domain salt with the level and seed, so observability grouping does not leak the raw seed.
- `buildDayPrompt` includes `session.run.seed` in `cachedObservation` and in the observation cache key, so two seeds cannot share a cached observation body.
- `capabilityEnforcementReport` measures the real tool boundary via `measureToolBoundary(declaredTools, exposedTools)` (defaulting to `false` when unmeasured, never `true`).
- `promptParityGate` hashes both transcripts and requires `parity.compared > 0 && parity.parityHeld && mismatchedPrompts.length === 0`.
- `validityReleaseReport` requires every evaluated gate to pass and the strict V1–V13 profile to be present.
- `applyPromptPerturbation` / `displayAreaFields` change names and labels only, never state.
- Support costs (provider usage, retries, overflow counts) live on `PromptWindow` (`alertsDropped`, `criticalAlertsDropped`, `overflow`, `truncated`, `promptContentHash`) rather than in farm economics.

## Gaps logged

- **F-03 (Medium)** — `validateRegisteredToolReferenceStrict` is exported but never called; fail-closed strict validation is not part of any live path.
- **F-04 (Low)** — `assertFrostHarvestGateParity` has zero callers; the documented parity pin is inert (the live `frostHarvestGateForField` delegates to the same `frostHarvestGate`).
- Repeatability across seeds `2`/`3` and 730 days was asserted from deterministic source, not executed.
