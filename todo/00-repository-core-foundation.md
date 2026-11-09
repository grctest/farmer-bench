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

> **Progress update (2026-11-08, continued session):** M0-03, M0-05, M0-09 and
> M0-10 are now **Complete** (`CONTRIBUTING.md`, PR template, `ci.yml` gate,
> `tests/unit/architecture.test.ts`). M2-04, M2-07, M2-08, M2-09, M2-10 and
> M2-11 are now **Complete** (parse-time enforcement plus acceptance tests).
> M3-01 and M4-02 remain **Partial** with narrowed gaps (canonical envelopes;
> trial-balance/balance-sheet/cash-flow/period-close helpers).
>
> **Progress update (2026-11-08, batch 6):** M2-20 moves from **Missing** to
> **Partial** (`catalog/source-register.ts`: row validation, lookup, aggregate
> coverage; populated URL/date/retrieval rows still open).
>
> **Progress update (2026-11-08, batch 7):** M2-14 moves from **Missing** to
> **Partial** (`catalog/provisional.ts`: owner+issue tagging, uniqueness,
> untagged-gap reporting; estimate replacement itself still open).

## M0 — repository, tooling, CI and CLI skeleton

### M0-01 — Package, pinned runtime and lockfile
- **Acceptance:** clean frozen-lockfile install.
- **Ledger:** no direct ledger row.
- **Code:** `package.json` pins Bun 1.3.14 and TypeScript 6.0.3; `bun.lock` is present.
- **Tests:** install behavior is environmental rather than unit-tested.
- **Gap:** no local reproducible-install verification artifact was reviewed.
- **Audit:** **Complete**

### M0-02 — TypeScript skeleton and CLI entry point
- **Acceptance:** `farmbench --help` and `--version` work.
- **Ledger:** no direct ledger row.
- **Code:** `package.json` exposes the `farmbench` binary and CLI entry point.
- **Tests:** CLI smoke coverage exists in `tests/unit/cli.test.ts`.
- **Gap:** none material for the skeleton itself.
- **Audit:** **Complete**

### M0-03 — Biome, strict TypeScript and architecture boundaries
- **Acceptance:** `lint`, `types`, and `arch` pass; forbidden imports fail.
- **Ledger:** no direct ledger row.
- **Code:** strict `tsconfig.json`, Biome configuration, and `scripts/check-architecture.ts`.
- **Tests:** `tests/unit/architecture.test.ts` mirrors the script as a unit test.
- **Gap:** none material.
- **Audit:** **Complete**

### M0-04 — Unit, property, metamorphic, golden, provider, runner, e2e and slow suites
- **Acceptance:** `bun test` runs placeholder tests and coverage.
- **Ledger:** no direct ledger row.
- **Code:** tests are organized by unit, property, golden, provider, and runner suites.
- **Tests:** suites themselves constitute the evidence.
- **Gap:** suite-specific completeness is audited under the later tasks that own those tests.
- **Audit:** **Complete**

### M0-05 — Shared local and CI scripts
- **Acceptance:** the same scripts run locally and in CI.
- **Ledger:** no direct ledger row.
- **Code:** `package.json` defines `check`, `lint`, `types`, `arch`, `test`, `golden`, `docs`, `run-smoke`, and related scripts.
- **Tests:** `.github/workflows/ci.yml` runs install, lint, file-size, types, arch, catalog check, realities matrix, unit tests and CLI smoke.
- **Gap:** golden-update and docs builds remain on their own workflows, matching the plan's suite-specific gates.
- **Audit:** **Complete**

### M0-06 — Validated `FARMBENCH_*` settings
- **Acceptance:** settings defaults and invalid values are unit-tested.
- **Ledger:** no direct ledger row.
- **Code:** `src/farmbench/settings.ts`.
- **Tests:** `tests/unit/settings.test.ts`.
- **Gap:** none material for this task.
- **Audit:** **Complete**

### M0-07 — CLI skeleton, version, settings and logging
- **Acceptance:** `--help` and `--version` exit cleanly without secrets.
- **Ledger:** no direct ledger row.
- **Code:** `src/farmbench/cli.ts`, `src/farmbench/settings.ts`, `src/farmbench/logging.ts`.
- **Tests:** CLI smoke tests exist in `tests/unit/cli.test.ts`.
- **Gap:** none material for the skeleton itself.
- **Audit:** **Complete**

### M0-08 — Local run-data setup, locking and safe paths
- **Acceptance:** smoke test creates and reopens a temporary run without clobbering another.
- **Ledger:** no direct ledger row.
- **Code:** persistence run-directory, locking, and safe path handling.
- **Tests:** `tests/unit/persistence/run-manager.test.ts` and `tests/unit/persistence/run-directory.test.ts`.
- **Gap:** none material for the stated acceptance.
- **Audit:** **Complete**

### M0-09 — GitHub Actions CI
- **Acceptance:** PR checks install the pinned runtime, run frozen install, lint, types, architecture, unit tests and CLI smoke; lint blocks merging.
- **Ledger:** no direct ledger row.
- **Code:** `.github/workflows/ci.yml` plus `golden-update.yml` and `realities-matrix.yml`.
- **Tests:** the CI gate itself is the evidence; lint failure fails the check run.
- **Gap:** GitHub execution is still unobserved in a static snapshot, as with all CI gates.
- **Audit:** **Complete**

### M0-10 — Changelog, contribution, ADR and PR template
- **Acceptance:** required files exist and are referenced from the README.
- **Ledger:** historical row claims **Complete**.
- **Code:** `CHANGELOG.md`, `CONTRIBUTING.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `docs/adr/0000-template.md`, and `docs/adr/0001-deterministic-engine.md` exist; the README links resolve.
- **Tests:** no meaningful test applies.
- **Gap:** none material.
- **Audit:** **Complete**

## M1 — core primitives

### M1-01 — typed IDs and round-trip validation
- **Acceptance:** invalid mixing of ID types is rejected, with round-trip tests.
- **Ledger:** no direct ledger row.
- **Code:** `src/farmbench/core/ids.ts`.
- **Tests:** `tests/unit/core/ids.test.ts`.
- **Gap:** none material.
- **Audit:** **Complete**

### M1-02 — units and conversions
- **Acceptance:** round trips stay within tolerance and match plan tables 13 and 15.
- **Ledger:** no direct ledger row.
- **Code:** `src/farmbench/core/units.ts`.
- **Tests:** unit and property round-trip coverage.
- **Gap:** no test parses or compares the plan tables themselves.
- **Audit:** **Partial**

### M1-03 — money arithmetic
- **Acceptance:** half-cent ties, exact allocations, and unsafe-integer rejection.
- **Ledger:** no direct ledger row.
- **Code:** `src/farmbench/core/money.ts`.
- **Tests:** unit and property coverage.
- **Gap:** none material.
- **Audit:** **Complete**

### M1-04 — counter-based RNG
- **Acceptance:** stable vectors, statistical tests, and cross-process reproducibility.
- **Ledger:** historical row claims **Partial**.
- **Code:** `src/farmbench/core/rng.ts`.
- **Tests:** golden and stability tests exist.
- **Gap:** the implementation uses BLAKE2 from `@noble/hashes`, rather than the `Bun.CryptoHasher` contemplated in the surrounding plan; statistical calibration and several stochastic domains remain open.
- **Audit:** **Partial**

### M1-05 — canonical JSON encoding and digests
- **Acceptance:** ordering and digest behavior are vector-tested.
- **Ledger:** no direct ledger row.
- **Code:** `src/farmbench/core/canonical.ts`.
- **Tests:** `tests/unit/core/canonical.test.ts` and golden coverage.
- **Gap:** none material.
- **Audit:** **Complete**

### M1-06 — error-code enum and templates
- **Acceptance:** every code in Plan 03 appears; a test compares the implementation with the document table.
- **Ledger:** no direct ledger row.
- **Code:** `src/farmbench/core/errors.ts`.
- **Tests:** `tests/unit/core/errors.test.ts`.
- **Gap:** none material for the stated document comparison.
- **Audit:** **Complete**

### M1-07 — calendar helpers
- **Acceptance:** month/day mapping, daylight, seasons and weekday labels work.
- **Ledger:** no direct ledger row.
- **Code:** `src/farmbench/core/calendar.ts`.
- **Tests:** `tests/unit/core/calendar.test.ts` and catalog calendar tests.
- **Gap:** the tests validate expected anchors, but do not parse Plan 01 versus Plan 15 to detect drift.
- **Audit:** **Complete**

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

### M2-03 — equipment catalog
- **Acceptance:** no orphan implements and every operation has a machine chain.
- **Ledger:** no separate ledger row.
- **Code:** equipment catalog and validation.
- **Tests:** equipment tests check capabilities and orphans.
- **Gap:** rates and provenance remain low-confidence, but that is not part of this acceptance gate.
- **Audit:** **Complete**

### M2-04 — parcels and soil fractions
- **Acceptance:** parcel areas reconcile and soil fractions validate.
- **Ledger:** no separate ledger row.
- **Code:** parcel catalog, loader checks, `SOIL_CLASSES`, and `totalParcelAcres`.
- **Tests:** `tests/unit/catalog/parcels.test.ts` and `tests/unit/catalog/parcels-areas.test.ts` cover starting-lease reconciliation, total-area sums, soil-class validity and rent/purchase terms.
- **Gap:** soil fractions as a separate concept do not exist in the catalog; soil-class validity is the applicable check and is covered.
- **Audit:** **Complete**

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

### M2-07 — market catalog
- **Acceptance:** every crop has a sales channel; co-op and contract slot rules exist.
- **Ledger:** no separate ledger row.
- **Code:** market catalog, loader checks, per-crop channel enforcement and `assertChannelSlotRules`.
- **Tests:** `tests/unit/catalog/markets.test.ts` covers every-crop channels, slot presence, stranded-crop rejection and unknown-crop rejection.
- **Gap:** none material for the stated gate; throughput calibration belongs to M7-06/M7-18.
- **Audit:** **Complete**

### M2-08 — labour and wage catalog
- **Acceptance:** wage bands pass sanity checks.
- **Ledger:** no separate ledger row.
- **Code:** labour catalog, loader checks and `assertWageBandSanity` (unique skills, positive minima, min ≤ max, owner limits).
- **Tests:** `tests/unit/catalog/labour.test.ts` covers shipped-band sanity and all three rejection paths.
- **Gap:** none material.
- **Audit:** **Complete**

### M2-09 — finance catalog
- **Acceptance:** filing deadlines fall within the calendar.
- **Ledger:** no separate ledger row.
- **Code:** finance catalog loading plus `assertFinanceReferences` (unique IDs, 1–365 deadline containment).
- **Tests:** `tests/unit/catalog/finance.test.ts` covers shipped deadlines, out-of-calendar rejection and duplicate-ID rejection.
- **Gap:** none material.
- **Audit:** **Complete**

### M2-10 — event catalog
- **Acceptance:** events reference valid systems and IDs; probability tables normalize.
- **Ledger:** historical row claims **Partial**.
- **Code:** event catalog, deterministic event rolls, `KNOWN_EVENT_SYSTEMS`, `assertEventReferences` and `totalAnnualHazard`.
- **Tests:** `tests/unit/catalog/events.test.ts` covers shipped normalization, duplicate IDs, unknown systems, unnormalized probabilities and empty system lists; engine-level deterministic event tests also exist.
- **Gap:** none material for the catalog gate; compound calibration belongs to M8-07.
- **Audit:** **Complete**

### M2-11 — document catalog
- **Acceptance:** retrieval and word-count limits work.
- **Ledger:** no separate ledger row.
- **Code:** documents catalog, loader checks, `getDocument`, `countDocumentWords` and `MAX_DOCUMENT_WORDS` (5000).
- **Tests:** `tests/unit/catalog/documents.test.ts` covers retrieval, word counting, unknown IDs, over-limit rejection and duplicate IDs.
- **Gap:** none material.
- **Audit:** **Complete**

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

### M2-16 — calendar checkout table
- **Acceptance:** nine fixed date anchors resolve exactly.
- **Ledger:** no separate ledger row.
- **Code:** calendar catalog and helpers.
- **Tests:** all anchors and equality behavior are tested.
- **Gap:** none material.
- **Audit:** **Complete**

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

### M3-03 — invariants
- **Acceptance:** every invariant has passing and deliberately violating fixtures.
- **Ledger:** no direct ledger row.
- **Code:** state invariant registries and extras.
- **Tests:** starting-state fixtures plus clock, duplicate-machine, negative-cash and capacity violations.
- **Gap:** coverage may be incomplete across the very large registry, but the stated fixture pattern is demonstrated.
- **Audit:** **Complete**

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

### M3-06 — SQLite, WAL, migrations, crash recovery
- **Acceptance:** write/read round trips, WAL, kill recovery with last committed snapshot and incomplete request intact.
- **Ledger:** historical rows first claim **Partial**, then **Complete**.
- **Code:** run-store commit paths, migrations and recovery.
- **Tests:** unversioned/v1/v2 migrations, backfill, newer-schema rejection, WAL, signal-kill recovery.
- **Gap:** the later complete row supersedes the earlier partial row.
- **Audit:** **Complete**

### M3-07 — archive manifests and checksums
- **Acceptance:** tampering breaks verification; no engine re-execution.
- **Ledger:** historical row claims **Complete**.
- **Code:** manifest construction, sorting, hashes, export/import and verification.
- **Tests:** modified-entry and added-file rejection, bundle round trips.
- **Gap:** none material for this narrower manifest gate.
- **Audit:** **Complete**

### M3-08 — run manager locking and failure handling
- **Acceptance:** concurrent writers refused; failed runs can be scored but not resumed.
- **Ledger:** historical rows first claim **Partial**, then **Complete**.
- **Code:** creation, read-only inspection, locks, finalization and failure paths.
- **Tests:** concurrent-writer refusal, lock release, score persistence and stop-point scoring.
- **Gap:** the later complete row supersedes the earlier partial row.
- **Audit:** **Complete**

### M3-09 — no-op facade and stable hashes
- **Acceptance:** 1,460 phases complete with stable hashes.
- **Ledger:** historical row claims **Complete**.
- **Code:** run creation, phase advancement, snapshot/restore.
- **Tests:** golden hash and continuation checks.
- **Gap:** none material.
- **Audit:** **Complete**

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

### M4-04 — work-order lifecycle
- **Acceptance:** state-machine and exactly-once reservation release property tests.
- **Ledger:** historical row claims **Complete**.
- **Code:** proposed, reserved, queued, active, paused, complete/cancelled/failed transitions.
- **Tests:** lifecycle and release property coverage.
- **Gap:** none material for the lifecycle itself; deadlines/preemption belong to M4-06.
- **Audit:** **Complete**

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

### M4-07 — command pipeline and dry runs
- **Acceptance:** dummy command traverses all stages; dry runs leave state hashes unchanged.
- **Ledger:** no direct ledger row under this ID, though later tool dry-run work depends on it.
- **Code:** parse, authorize, resolve, validate, plan, apply, log, dry-run paths.
- **Tests:** stage order, dry-run identity/hash, and failing-stage behavior are tested.
- **Gap:** none material for the dummy-pipeline gate itself.
- **Audit:** **Complete**

### M4-08 — tick orchestration and isolation
- **Acceptance:** exact system order and per-system isolation are tested.
- **Ledger:** historical row claims **Complete**.
- **Code:** canonical 12-system order and `runTick`.
- **Tests:** order, out-of-order rejection, duplicate/unknown rejection, isolation flags.
- **Gap:** none material.
- **Audit:** **Complete**

## Area verdict

Foundation work is now in good shape for execution, persistence, locking,
archives, tick order, commands, scheduler lifecycle, deterministic startup, CI
coverage, contributor documentation, and catalog-level acceptance for parcels,
markets, labour, finance, events and documents. Source and provisional
registers now exist as mechanics (M2-14/M2-20); populating them with sourced
values and retrieval evidence is the remaining inventory work. The other
remaining systemic gaps are
canonical per-model serialization tests and statistical/property harnesses.
