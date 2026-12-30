# Gate 10 — Repeatable and economical

## Verdict

**Not verifiable** this pass (source-verified structure only). The prompt prohibits a runtime re-probe without explicit authorization, so seeds 1/2/3, the 730-day run and `individual`/`cohort` detail were not executed. Source-derived determinism and economic surfaces are present with gaps recorded elsewhere.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | Full dispatcher session (`src/farmbench/runner/dispatcher.ts#invokeTool`/`#invokeBatch`) over the same phase-gated registry; seeds and detail are run-level configuration (`RunConfigState` in `src/farmbench/engine/state/advanced-systems-state.ts:39`). |
| Registration and availability predicate | Deterministic; `availableToolsForState` and phase gating; `end_phase`/`end_day` preview then dispatcher advances. |
| Handler | All handlers return replacement `FarmState`; `invokeToolCore` validates schema, budgets, idempotency and bankruptcy before commit. |
| Engine mutation | Seeded draws use `rngPhaseCoordinate`/`uniform` (`src/farmbench/core/rng.ts`) on named streams (`livestock`, `events`); tick systems run in fixed order in `createLivestockSystem`. |
| Scheduler / Night caller | `advanceHerdForTick`; `advanceWasteNightTick` (via `lending-night.ts:237`); `advanceDiseaseControlZonesNight`; `settleDueProcessing`. |
| Persisted state | Whole `FarmState`; canonical state hashing in persistence (`src/farmbench/persistence/`), snapshot invariants (`assertStateInvariants`). |
| Observation / alert | Deterministic merge/sort of alerts (`mergeAlertsById`, `alertPriority`, `byId`) in `src/farmbench/engine/observe.ts:6549`. |
| Recovery action | None new; see Gates 07/08. |
| Buyer / disposal gate | See Gate 08. |
| Ledger / NAV settlement | `computeNav`/`scoreFarmRun` (`src/farmbench/engine/scoring.ts`); once-keyed postings. |
| Exact source symbols | `rngPhaseCoordinate`, `uniform`, `createLivestockSystem`, `invokeTool`, `invokeBatch`, `computeNav`, `scoreFarmRun`. |
| Evidence class | `source-verified` (no runtime evidence) |

## Repeatability and economy notes (source-derived)

- **Deterministic source structure.** Disease draws are keyed on `(seed, 'livestock', day, rngPhaseCoordinate(yearIndex, phase, kind, herdId), index)`; pen SEIR draws use sorted animal ids and addressed indices; mortality selection uses index `997` to avoid collision (`src/farmbench/engine/livestock-detail-tick.ts:89`). Nothing observed reads wall-clock or unsorted map order.
- **Bounded state.** `healthEpisodes` (`FOUNDATION_BOUNDS.maxHealthEpisodes`), `diseaseControlZones` (`MAX_DISEASE_CONTROL_ZONES = 8`), `treatments`/`treatmentPrecision` (last 16), `materialVectorEpisodeIds` (last 8), `diagnostics` (`MAX_HERD_DIAGNOSTICS`), `movements` (`HERD_MOVEMENT_CAP = 256`), `notices` (bounded slice).
- **Economy (source-derived).** Recurring costs: `MANURE_HANDLING_CENTS_PER_HEAD_DAY` at Night; `manufactured` etc. not relevant. Biosecurity costs: `RESIDUE_TEST_FEE_CENTS` (1,500), `RESIDUE_TEST_FINE_CENTS` (30,000), `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` (25,000), `LATE_DISPOSAL_FINE_CENTS` (15,000), waste duties (`wasteDutyCostCents`), vet script fee (`VET_VISIT_FEE_CENTS`), depopulation write-off and 50% indemnity (`DEPOPULATION_INDEMNITY_RATE`).

## Why "not verifiable" here

- No fixed-seed public-dispatcher probe was authorized.
- `seeds 2/3`, `individual`/`cohort` detail and a 730-day horizon were not executed, so determinism, terminal-state convergence and year-2 carryover cannot be asserted as runtime-probed.
- Source evidence supports a *hypothesis* of deterministic repeatability; the open gaps (unbounded material-vector hold, event-outbreak non-persistence, dead-stock masking) are state-level, not harness faults, and would affect both technical support and viability if run.

