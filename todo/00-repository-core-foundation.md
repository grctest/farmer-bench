# Repository, core, catalogs, state and scheduler — M0–M4

Scope: repository setup, core primitives, catalogs and rulesets, state model,
persistence, clock, scheduler, ledger, effects, work physics, queues, commands and tick order.

Primary sources:

- `plans/18-programming-todo-plan.md`
- `plans/17-implementation-spec.md`
- `plans/24-canonical-spec.md`
- `src/farmbench/core/`
- `src/farmbench/catalog/`
- `src/farmbench/engine/state/`
- `src/farmbench/engine/scheduler/`
- `src/farmbench/persistence/`
- `tests/unit/core/`
- `tests/unit/catalog/`
- `tests/unit/persistence/`
- `tests/property/`
- `tests/golden/`

## M1 — core primitives

### M1-02 — units and conversions
- **Acceptance:** round trips stay within tolerance and match plan tables 13 and 15.
- **Ledger:** no direct ledger row.
- **Code:** `src/farmbench/core/units.ts`.
- **Tests:** unit and property round-trip coverage.
- **Gap:** no test parses or compares the plan tables themselves.
- **Audit:** **Partial**

### M1-04 — counter-based RNG
- **Acceptance:** stable vectors, statistical tests, and cross-process reproducibility.
- **Ledger:** historical row claims **Partial**.
- **Code:** `src/farmbench/core/rng.ts`.
- **Tests:** golden and stability tests exist.
- **Gap:** the implementation uses BLAKE2 from `@noble/hashes`, rather than the `Bun.CryptoHasher` contemplated in the surrounding plan; statistical calibration and several stochastic domains remain open.
- **Audit:** **Partial**

## M2 — catalogs and rulesets

This is the largest “structure exists, proof is missing” area. Loading and
cross-reference behavior are generally present; catalog-level regression,
window/date, price-band, and provenance acceptance tests are often absent.

### M2-01 — crop catalogs
- **Acceptance:** Ajv validation, IDs, filenames, provenance, unresolved windows deferred explicitly, and calibration deferred to M5/M7.
- **Ledger:** no separate ledger row.
- **Code:** crop catalog files and schemas.
- **Tests:** crop identity and schema tests.
- **Gap:** canola-window resolution, yield ceilings, price bands, stress coefficients, and provenance acceptance remain deferred.
- **Audit:** **Partial**

### M2-02 — input and product catalogs
- **Acceptance:** referenced products exist; missing prices or uncalibrated dynamics are tracked, not invented.
- **Ledger:** no separate ledger row.
- **Code:** product catalogs and loader cross-references.
- **Tests:** product catalog tests.
- **Gap:** full commodity-by-livestock reference coverage and index-dynamics behavior are unproven.
- **Audit:** **Partial**

### M2-05 — animal production catalogs
- **Acceptance:** filenames match animal IDs, rations reference real feeds, production curves behave monotonically where required.
- **Ledger:** historical row claims **Partial**.
- **Code:** `animals.json` and loader validation.
- **Tests:** loader bundle checks only; no dedicated animal-catalog test file was found.
- **Gap:** single-file layout rather than one file per animal type, plus missing ration and monotonic-curve tests.
- **Audit:** **Partial**

### M2-06 — apiary catalog
- **Acceptance:** cross-references validate.
- **Ledger:** historical row claims **Partial**.
- **Code:** apiary catalog and loader checks.
- **Tests:** loader checks only; no catalog-specific apiary cross-reference test was found.
- **Gap:** engine behavior is tested elsewhere, but catalog-level acceptance is absent.
- **Audit:** **Partial**

### M2-12 — loader and cross-reference validation
- **Acceptance:** corrupt cross-references fail with precise paths.
- **Ledger:** catalog hash and loader tests pass.
- **Code:** `src/farmbench/catalog/loader.ts`.
- **Tests:** unknown, duplicate, and missing crop ID checks.
- **Gap:** full cross-reference matrix coverage and the standard-ruleset overlay remain unproven.
- **Audit:** **Partial**

### M2-13 — economic sanity table and CI margins
- **Acceptance:** margin, break-even, seed-cost, machine-hour, and plan-band checks run in CI.
- **Ledger:** no direct ledger row.
- **Code:** `scripts/catalog_lint.ts` and economics catalog support.
- **Tests:** only gross-revenue and provenance-gap checks were found.
- **Gap:** required margin and break-even checks are explicitly not computed.
- **Audit:** **Partial**

### M2-14 — replace provisional estimates
- **Acceptance:** no untagged numbers; every estimate has an owner and issue.
- **Ledger:** no direct ledger row.
- **Code:** `src/farmbench/catalog/provisional.ts` (owner+issue tagging, uniqueness, `untaggedProvisional` gap reporting; seed rows cover shipped engine/catalog estimates).
- **Tests:** economics tests confirm gaps remain.
- **Gap:** the actual estimate replacement (sourced values) remains an open inventory task.
- **Audit:** **Partial**

### M2-15 — realism catalogs
- **Acceptance:** each file loads, cross-references, validates against Plan 19 bands, and uses in-calendar dates.
- **Ledger:** programme and finance ledger rows describe engine behavior, not catalog validation.
- **Code:** realism catalog loading.
- **Tests:** loader checks only; no band-validation or 365-day containment tests.
- **Gap:** catalog-level acceptance is absent despite substantial downstream use.
- **Audit:** **Partial**

### M2-17 — extended-programme and chain catalogs
- **Acceptance:** load and cross-reference tests; every programme document contains a trap row.
- **Ledger:** extended-programme behavior is claimed elsewhere, but not this catalog gate.
- **Code:** realism catalog loading.
- **Tests:** loader checks only; no per-document trap-row test was found.
- **Gap:** engine trap helpers are not a substitute for the catalog-table test.
- **Audit:** **Partial**

### M2-18 — lender, insurance, community, waste, wellbeing and calendar catalogs
- **Acceptance:** load tests and CI diff against the Plan 01 calendar table.
- **Ledger:** no separate ledger row.
- **Code:** catalog files and loader checks, plus the new `catalog/data/community/neighbours.json` and `catalog/data/certifications/certifications.json` catalogs loaded and cross-referenced by `catalog/loader.ts`.
- **Tests:** internal consistency checks plus loader bundle coverage for community/certifications.
- **Gap:** the external Plan 01 equality/CI check is absent.
- **Audit:** **Partial**

### M2-19 — seeding rates and unit discipline
- **Acceptance:** real seed populations and cost calculations for all 15 crops; reject FS25 litres as agronomic input.
- **Ledger:** no direct ledger row.
- **Code:** crop seeds and generic unit helpers.
- **Tests:** generic unit conversions are tested, but no per-crop seed-cost/population or litre-rejection test was found.
- **Gap:** stand-establishment, °C-day convention enforcement, and 15-crop behavior are unproven.
- **Audit:** **Partial**

### M2-20 — source-verification register
- **Acceptance:** one row per sourced constant with URL, date, tolerance and retrieval; 200-seed aggregate checks.
- **Ledger:** no direct ledger row.
- **Code:** `src/farmbench/catalog/source-register.ts` (row validation, unique IDs, URL/date/tolerance checks, lookup, `aggregateCoverage` gap reporting; seed rows use the plan-citation convention, URLs null until real retrievals are recorded).
- **Tests:** none.
- **Gap:** populated per-constant rows with URLs/dates, retrieval evidence, and aggregate acceptance checks remain open.
- **Audit:** **Partial**

## M3 — state, persistence and clock

### M3-01 — domain models, canonical form and round trips
- **Acceptance:** every domain model has canonical serialization and JSON round-trip tests.
- **Ledger:** no direct ledger row.
- **Code:** aggregate state types plus `src/farmbench/engine/state/canonical.ts` (`toCanonical`, `encodeCanonical`, `hashCanonical`, `parseCanonicalEnvelope`, `roundTripCanonical`).
- **Tests:** no systematic per-model `to_canonical()` or round-trip tests were found.
- **Gap:** the envelope helpers exist but per-model adoption and the round-trip suite remain open.
- **Audit:** **Partial**

### M3-02 — aggregate state, run context and lookup helpers
- **Acceptance:** immutable catalog references and no copied catalog data.
- **Ledger:** no direct ledger row.
- **Code:** aggregate state, facade refs, and scenario helpers.
- **Tests:** value tests exist, but immutability and no-copy tests do not.
- **Gap:** reference discipline is assumed rather than enforced by tests.
- **Audit:** **Partial**

### M3-04 — clock, phases and calendar progression
- **Acceptance:** 365×4 ticks, monotonic progression and correct season boundaries.
- **Ledger:** no direct ledger row.
- **Code:** tick/phase/day/year progression.
- **Tests:** cycle and rollover behavior are tested, but no seasonal-boundary property suite was found.
- **Audit:** **Partial**

### M3-05 — starting farm from seed and catalog
- **Acceptance:** same seed produces the same state hash; different seeds stay within stated bands.
- **Ledger:** no direct ledger row.
- **Code:** scenario construction, facade snapshots, hashes.
- **Tests:** determinism and golden-hash tests exist.
- **Gap:** current tests assert identical behavior, not controlled variation across seeds.
- **Audit:** **Partial**

## M4 — effects, ledger and scheduler

### M4-01 — effect system and invariant fuzzing
- **Acceptance:** generated effect streams never break invariants or are rejected.
- **Ledger:** no direct ledger row.
- **Code:** closed effect set, single apply path, bounds, canonical encodings/hashes.
- **Tests:** post/set/delta/ledger-sync unit tests exist, but no effect-stream fuzz test was found.
- **Gap:** the required fuzz harness is absent.
- **Audit:** **Partial**

### M4-02 — double-entry ledger and reports
- **Acceptance:** all postings balance; reports reconcile exactly.
- **Ledger:** no direct ledger row.
- **Code:** chart of accounts, posting logic, P&L and balance helpers, `trialBalanceCents`, `balanceSheetCents`, `cashFlowCents`, `closePeriod`, plus report builders `buildBalanceSheetReport`/`buildCashFlowReport` in `financial-report.ts` (existing report output unchanged).
- **Tests:** balanced, rejected unbalanced/unknown/repeated/non-positive posting tests exist.
- **Gap:** no posting-stream property test and no period-close/cash-flow/balance-sheet reconciliation tests were found.
- **Audit:** **Partial**

### M4-03 — capacity model
- **Acceptance:** table tests against documented examples.
- **Ledger:** historical row claims **Partial**.
- **Code:** daylight, weather and resource-window calculations.
- **Tests:** window/daylight/resource, night and winter behavior tests exist.
- **Gap:** tests do not compare against Plan 01/09 tables.
- **Audit:** **Partial**

### M4-05 — pass-distance physics
- **Acceptance:** reference machine/field table matches within 2%.
- **Ledger:** no direct ledger row.
- **Code:** rate, passes, fuel, wear and progress calculations.
- **Tests:** selected reference examples match.
- **Gap:** full table coverage and trafficability integration are unproven.
- **Audit:** **Partial**

### M4-06 — queue priority, deadlines, preemption and fairness
- **Acceptance:** ordering, reorder and cancel behavior.
- **Ledger:** historical row claims **Partial**.
- **Code:** priority/age/ID sorting, capacity queuing, reorder tools, weather-pause resume, `dueDay` deadlines (`isOverdue`, deadline-aware `sortWorkOrders` with unchanged undated order), `preemptForHigherPriority` (pause, release machine, stale-mark for the free-machine path; operator pauses never auto-resume) and fairness selectors (`queueWaitTicks`, `longestWaitingQueued`).
- **Tests:** ordering and cancel tests exist.
- **Gap:** deadline/preemption/fairness acceptance tests and nightly engine wiring remain absent.
- **Audit:** **Partial**

## Remaining focus

The completed foundation tasks were removed. What remains is sourced catalog
values and retrieval evidence (M2-14/M2-20), canonical per-model serialization
tests, and broader statistical/property harnesses.
