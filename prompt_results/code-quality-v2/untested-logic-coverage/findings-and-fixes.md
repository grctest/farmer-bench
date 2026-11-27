# Findings and proposed fixes — untested logic coverage (v2)

**ANALYSIS ONLY — READ-ONLY AUDIT.** No source, test, config, `lat.md/`, README, CONTRIBUTING, plan, generated file, or cache was intentionally changed. Every "Fix" below is a severity-ranked **proposal** with exact file/symbol detail for a later, separately authorized implementation request. Evidence is fresh (2026-11-25 UTC) from focused `bun test --coverage` runs, zero-reference greps, source reads, and read-only CLI probes; raw output is in [validation-evidence.md](validation-evidence.md).

Severity reflects risk of a *silent regression that no existing narrow test would catch*, not percentage points. Prior-audit findings were re-verified against current code and are largely landed (see "Verified drift" below); the gaps below are what remain.

## Summary table — in scope

| ID | Severity | Finding | Exact target | Proposed suite |
|---|---|---|---|---|
| F-01 | **High** | Documented fail-loud helper `firstOrThrow` has zero test references; its named-error branch is uncovered | `src/farmbench/core/first.ts#firstOrThrow`, production caller `src/farmbench/engine/livestock-detail-tick.ts:437` | new `tests/unit/core/first.test.ts` |
| F-02 | **High** | `roundHalfEvenRatio` is only ever tested on exact ties; the round-down and round-up branches (and zero-denominator rejection) are untested | `src/farmbench/core/money.ts#roundHalfEvenRatio:60-77` | `tests/unit/core/money.test.ts` |
| F-03 | **High** | Canonical JSON's typed rejection branches for unrepresentable shapes have no assertions; hash-order/canonical-integrity contract is only half pinned | `src/farmbench/core/canonical.ts#encode:110,131,136,150-152` | `tests/unit/core/canonical.test.ts` |
| F-04 | **Medium** | `blockedAlternatives` advertises `assign_task`/`delegate_work_order` only when crew are hired; that branch is never covered | `src/farmbench/tools/tool-codes.ts#blockedAlternatives:127-132` | `tests/unit/tools/boundary.test.ts` |
| F-05 | **Medium** | `buildDayPrompt` late degradation steps (`postings` >25 trim, `yesterday` drop) are unreachable in tests, so `trimmedSections` is never asserted for them | `src/farmbench/providers/prompt.ts#buildDayPrompt:517-522,610-611` | `tests/unit/providers/p0-prompt-pipeline.test.ts` |
| F-06 | **Medium** | 34 of 35 fast-check properties use an unseeded random stream, so a failure is not reproducible from the test file | all `tests/property/**/*.test.ts` with bare `fc.assert` | `tests/property/**` |
| F-07 | **Low** | Coordinate boundary rejections in calendar helpers are not asserted | `src/farmbench/core/calendar.ts#absoluteRunDay:96,99`, `#weekdayForRunDay:160`, `#runDayFromCalendarDate:124` | `tests/unit/core/calendar.test.ts` |
| F-08 | **Info** | Defensive guards remain uncovered but are accepted (no test proposed) | `rng.ts:140,336-339,395,512-513`; `canonical.ts:114,137,166,206`; `money.ts:143,154-156`; `numerics.ts:38,45-47` | none |

## Summary table — out-of-scope blockers

| ID | Severity | Blocker | Evidence |
|---|---|---|---|
| B-01 | **Info (blocker)** | `lat check` is red; full `bun test --coverage` exceeds 840 s and emits two failures, one reproducible in isolation | [validation-evidence.md](validation-evidence.md) "Full-suite coverage attempt", "lat check" |
| B-02 | **Info (blocker)** | No `lat` CLI on PATH and `lat_check` tool exposes no detailed errors; read-only heuristics used instead | `lat: command not found`; `lat_check` → `Check failed` |

---

## F-01 — High — `firstOrThrow` fail-loud branch is entirely untested

- **Contract:** `lat.md/core-primitives.md:35` states `[[src/farmbench/core/first.ts#firstOrThrow]] "turns missing-first-element bugs into named failures"`. The module's own header says "fail loud instead of absorbing undefined".
- **Evidence:** `grep -rn "firstOrThrow\|\bfirst(" tests --include=*.ts` finds only a *local* `first` helper at `tests/property/engine/state-canonical.test.ts:25`; no test imports `src/farmbench/core/first.ts`. Focused coverage lists `core/first.ts` at 0% funcs / 14.29% lines (`9,15-19` uncovered). The only production caller is `src/farmbench/engine/livestock-detail-tick.ts:437` (`firstOrThrow(cohorts, 'herd cohorts')`), so an empty-cohort regression would return `undefined` into a detail-tick path with no narrow test.
- **Effect:** Changing `firstOrThrow` to mirror `first` (return `undefined`) or dropping the label from the message would pass the entire suite. The named-failure contract that protects the livestock detail tick is invisible to tests.
- **Proposed fix (tests):** new `tests/unit/core/first.test.ts` with one `describe` carrying `// @lat: [[unit-core#Core unit tests#fail-loud indexed access]]`:
  - before: no test file exists. after:
    ```ts
    expect(first([])).toBeUndefined();
    expect(first(['a', 'b'])).toBe('a');
    expect(() => firstOrThrow([], 'herd cohorts')).toThrow(RangeError);
    expect(() => firstOrThrow([], 'herd cohorts')).toThrow(
      'herd cohorts must have at least one entry',
    );
    expect(firstOrThrow(['H-001', 'H-002'], 'herd cohorts')).toBe('H-001');
    ```
  - Pure inputs; no seed, no provider. Error code asserted: `RangeError` with the exact label-bearing message.
  - Spec: add leaf `## fail-loud indexed access` to `lat.md/tests/unit-core.md` with leading paragraph "Verifies that missing first elements are returned as `undefined` by `first` and raised as a named `RangeError` by `firstOrThrow`." and `Covers [[tests/unit/core/first.test.ts]] with 2 tests.`
  - Type guards: `expectTypeOf(first<string>).returns.toEqualTypeOf<string | undefined>();` and `expectTypeOf(firstOrThrow<string>).returns.toBeString();`

## F-02 — High — half-even rounding's non-tie branches are never exercised

- **Contract:** `lat.md/core-primitives.md:17` lists `roundHalfEvenRatio` as one of the helpers that "keep splits and prorations exact"; `lat.md/design-decisions.md#Determinism first` makes exact arithmetic load-bearing for comparability.
- **Evidence:** `src/farmbench/core/money.ts#roundHalfEvenRatio:60-77` has four outcome branches: denominator zero (61), round down (72, `doubledRemainder < absoluteDenominator`), round up (75, `>`), and tie (77). `tests/unit/core/money.test.ts:18-21` uses only `5/2, 7/2, -5/2, -7/2` — every case is an exact tie; `applyRatioHalfEven(101,1,2)`/`(103,1,2)` are also ties. Focused coverage (`money.test.ts` + `property/core/money.test.ts` + `p0-canonical-persistence.test.ts`) reports `money.ts` 94.31% lines with `61,72,75,143,154-156` uncovered.
- **Effect:** A regression that swapped the `<` and `>` returns, or always rounded up, would pass every existing money test and silently change proration/ledger math and thus scores.
- **Proposed fix (tests):** extend the existing `money primitives` describe in `tests/unit/core/money.test.ts` (reuse its `// @lat: [[unit-core#Core unit tests#money primitives]]`):
  ```ts
  expect(roundHalfEvenRatio(4n, 3n)).toBe(1n);   // < denominator
  expect(roundHalfEvenRatio(5n, 3n)).toBe(2n);   // > denominator
  expect(roundHalfEvenRatio(-4n, 3n)).toBe(-1n);
  expect(roundHalfEvenRatio(-5n, 3n)).toBe(-2n);
  expect(roundHalfEvenRatio(1n, -3n)).toBe(0n);
  expect(() => roundHalfEvenRatio(1n, 0n)).toThrow('denominator must not be zero');
  ```
  Probe confirms `4/3 → 1`, `5/3 → 2`. Spec change: bump `lat.md/tests/unit-core.md:49` `with 6 tests.` → `with 7 tests.` Type guards: pin `roundHalfEvenRatio` parameter(0) to `bigint` and return to `bigint`.

## F-03 — High — canonical JSON typed rejections are only partly pinned

- **Contract:** `lat.md/design-decisions.md#Hash order` requires a fixed, explicit order for anything reaching a hash; `lat.md/provenance-integrity.md#Canonical hashing` treats `canonicalHash` as run identity. `src/farmbench/core/canonical.ts#encode` rejects shapes JSON would silently lose/rewrite.
- **Evidence:** `tests/unit/core/canonical.test.ts` covers NaN, unsafe integer, `undefined`, bigint, cycles and the reserved `$farmbenchType` key, but not: non-string `Map` keys (`:110`), non-plain objects (`:131`), symbol keys (`:136`), or accessor properties (`:150-152`). Focused coverage: `canonical.ts` 94.78% lines with `110,131,136,150-152` uncovered.
- **Effect:** Removing any of these guards would make canonical serialization silently accept a value whose encoding could differ across platforms or hide a prototype/symbol — changing hashes without any narrow test failing (only a golden hash might eventually notice).
- **Proposed fix (tests):** extend `canonicalStringify` describe in `tests/unit/core/canonical.test.ts` (reuse `// @lat: [[unit-core#Core unit tests#canonicalStringify]]`):
  ```ts
  const symbolKey = { [Symbol('k')]: 1 };
  const accessor = Object.defineProperty({}, 'x', { get: () => 1, enumerable: true });
  expect(() => canonicalStringify(new Map([[1, 'a']]))).toThrow(
    'Canonical JSON Map keys must be strings');
  expect(() => canonicalStringify(new Date(0))).toThrow(
    'Canonical JSON only allows plain objects');
  expect(() => canonicalStringify(symbolKey)).toThrow(
    'Canonical JSON does not allow symbol keys');
  expect(() => canonicalStringify(accessor)).toThrow(
    'Canonical JSON does not allow accessor properties');
  ```
  Probe confirms all four exact messages. Spec: bump `lat.md/tests/unit-core.md:19` `with 6 tests.` → `with 7 tests.` Type guards: `expectTypeOf(canonicalStringify).parameter(0).toEqualTypeOf<unknown>();`, `.returns.toBeString();`

## F-04 — Medium — `blockedAlternatives` crew-hired branch is dead test code

- **Contract:** `src/farmbench/tools/tool-codes.ts#blockedAlternatives:119-135` advertises recovery escapes filtered by `callable` and expands to include `assign_task`/`delegate_work_order` when `crewHired > 0`. It is consumed at `src/farmbench/runner/dispatcher.ts:1061` to build the agent-visible `alternatives` on an `OWNER_CAPABILITY_BLOCKED` envelope.
- **Evidence:** six suites that exercise owner injury (`agent-readiness-v2-crew-solo.test.ts:228`, `agent-readiness-wave-h.test.ts:275`, `w3-runner.test.ts:75`, `deferred-wiring.test.ts:167`, `p1-ancillary-income.test.ts:54`, `owner-work-capacity.test.ts:129`) assert only the solo branch. Combined coverage leaves `tool-codes.ts:127-132` uncovered (80% funcs / 95.55% lines). Probe: `blockedAlternatives(all,0) → [get_owner_status,rest_until_fit,end_day]`, `blockedAlternatives(all,1) → + assign_task, delegate_work_order`.
- **Effect:** Dropping the two delegation escapes for a crewed but injured owner would change agent guidance with no test signal.
- **Proposed fix (tests):** extend `result-code inventory` in `tests/unit/tools/boundary.test.ts` (reuse `// @lat: [[unit-tools#Tool unit tests#result-code inventory]]`), importing `blockedAlternatives` and asserting both arrays plus a `callable`-filtered case. Spec: bump `lat.md/tests/unit-tools.md:37` `with 2 tests.` → `with 3 tests.` Type guards: `expectTypeOf(blockedAlternatives).returns.toEqualTypeOf<readonly string[]>();`

## F-05 — Medium — prompt late-trim degradations are never observed

- **Contract:** `lat.md/providers.md#Prompt module` documents prompt-window budgeting; `lat.md/error-model.md#Fallback warnings` requires degradations to be recorded, not swallowed. `src/farmbench/providers/prompt.ts#buildDayPrompt:617-624` pushes each applied trim's `name` into `window.trimmedSections` (`:658`).
- **Evidence:** providers-only coverage: `prompt.ts` 98.47% lines with `517-522` (`postings` >25 trim) and `610-611` (`yesterday` drop) uncovered. No test builds an observation with >25 postings, and the existing `yesterday` test (`session-day-loop.test.ts:131`) only checks the prompt text, not `trimmedSections`.
- **Effect:** A regression that skipped these trims (or failed to name them) would make an oversized prompt silently overflow or hide degradation from manifests.
- **Proposed fix (tests):** extend `prompt windows are honest about truncation` in `tests/unit/providers/p0-prompt-pipeline.test.ts` (reuse `// @lat: [[unit-providers#Provider unit tests#prompt windows are honest about truncation]]`) with `createRun({ seed: 'p0-late-trims' })`, a deterministic oversized day-1 observation fixture (>25 postings + `yesterday`), `buildDayPrompt(session, 1, 1200)`, and assertions `window.trimmedSections` contains `'postings'` and `'yesterday'`. The exact fixture shape should follow `session-day-loop.test.ts:107-132`; it is not invented in this audit. Spec: bump `lat.md/tests/unit-providers.md:61` `with 3 tests.` → `with 4 tests.`

## F-06 — Medium — property tests are not seed-addressed

- **Contract:** prompt §3.5 forbids unseeded randomness and requires repeatability by running twice; `lat.md/design-decisions.md#Determinism first` addresses every stochastic path by seed.
- **Evidence:** `grep -rn "fc.assert" tests/property --include=*.ts | wc -l` → 35. `grep -rn "seed:" tests/property --include=*.ts` → only `rng-calibration.test.ts:182` is a fast-check `{ seed: 1 }` (the prior audit's fix); the other matches are simulation seeds, not fast-check options.
- **Effect:** A property failure found in CI cannot be replayed from the test file; bisecting or minimizing it requires reconstructing the random seed. This weakens the narrowest-failure goal even though the assertions themselves are sound.
- **Proposed fix (tests):** add `{ seed: 1, numRuns: <current default> }` to each bare `fc.assert(...)` in `tests/property/**`, preserving the property and all expectations. No spec change; no assertion weakened. Choose `numRuns` to keep the ~3.4 s core-property runtime comparable.

## F-07 — Low — calendar coordinate boundary rejects are unasserted

- **Contract:** `lat.md/core-primitives.md#Calendar` fixes `absoluteRunDay`/`weekdayForRunDay`/`runDayFromCalendarDate` as the single coordinate converters; `lat.md/testing.md` expects boundary failures to be asserted.
- **Evidence:** combined coverage of five calendar-related suites: `calendar.ts` 93.96% lines with `96,99,124,160` uncovered. Probes confirm `absoluteRunDay(-1,1)`, `absoluteRunDay(0,366)`, `weekdayForRunDay(1,-1)`, `runDayFromCalendarDate(13,1)` throw the exact `RangeError` messages.
- **Effect:** Silent acceptance of a negative year, day 366, or month 13 would corrupt attempt-horizon math without a narrow failure.
- **Proposed fix (tests):** extend `fixed crop-year calendar` in `tests/unit/core/calendar.test.ts` (reuse its backlink), importing `absoluteRunDay` and asserting the four throws. Spec: bump `lat.md/tests/unit-core.md:13` `with 7 tests.` → `with 8 tests.`

## F-08 — Info — accepted uncovered defensive branches

No test proposed. These guards cannot fail at documented valid inputs and are implementation-fault defenses, not domain behaviors: `rng.ts:140` (>4 GiB frame), `336-339` (Poisson non-convergence), `395` (beta normalization), `512-513` (gamma attempt limit); `canonical.ts:114,137,166,206`; `money.ts:143,154-156` ("missing remainder"/"could not distribute"); `numerics.ts:38,45-47` (finite-overflow). Record them in the coverage ledger so a future reviewer does not mistake them for oversights. Do not contort tests (e.g. allocate >4 GiB) to cover them.

---

## Out-of-scope blockers

### B-01 — Info (blocker) — baseline validation is red

- `lat check` (provided tool) returns only: `Check failed`. No `lat` CLI is installed (`lat: command not found`), so detailed diagnostics are unavailable.
- A read-only backlink heuristic over all 1480 `@lat:` refs found 3 unresolved spec targets (likely contributors): `tests/unit/p0-canonical-persistence.test.ts:41` → missing `unit-core#Core unit tests#canonical state invariants`; `tests/unit/p0-canonical-persistence.test.ts:137` → missing `unit-persistence#Persistence unit tests#P0 persistence invariants`; `tests/unit/validity/release-verifiers.test.ts:79` → missing `unit-validity#Validity unit tests#release verifiers`. Other heuristic checks (2373 source-symbol links, relative links, leading-paragraph length) are clean.
- Full `bun test --coverage` exited 124 at the 840 s cap. It emitted a 90 s test timeout in `tests/unit/cli.test.ts` ("runs the scored scripted farm-year driver", 276,637.76 ms wall) and a failure in `tests/unit/zz-todo-v3-contracts.test.ts:794` (unexpected stderr warning `rankability: board has an entry with 1 ranked attempts; 5 are required to publish (V10)`). The latter reproduces in isolation: `37 pass / 1 fail`, exit 1.
- **Effect:** a developer cannot rely on a green baseline, and "run twice" verification is noisy. **Proposal (not applied):** clear the three dangling backlinks (add spec leaves with descriptions or correct the links), then triage the two full-suite failures separately. Do not loosen any failing test to make a check pass.

### B-02 — Info (blocker) — `lat` tooling unavailable

No `lat` binary on PATH and the `lat_check` tool does not expose per-error output; read-only scripts in `/tmp/opencode/` were used to approximate the failing checks. Record the exact tool output (`Check failed`) rather than inferring an all-clear.

---

## Verified drift (prior audit cross-check, not new findings)

The earlier `code-quality/untested-logic-coverage/` audit's findings were re-verified against current source and are **landed**: F-01 HarnessError test (`boundary.test.ts:100-114`), F-02 persisted boundary parsers (`persisted-json-boundaries.test.ts`), F-03 provider taxonomy + F-04 injected clock (`provider-paths.test.ts:94-232`, `types.ts:107,135`), F-05 RNG coordinate/choice/gamma assertions, F-06 fallback scope tests, F-07 bounded prefix-cache regression with `{ seed: 1 }` (`rng-calibration.test.ts:173-183`), F-08 result-code predicates + queued/partial mapping (`boundary.test.ts:308-348`), F-09 legacy quantity/arg readers. `core/errors.ts`, `core/fallback-warnings.ts`, `persistence/persisted-json.ts`, `providers/types.ts`, and `tools/registry-types.ts` are now 100% lines in focused coverage. These are reported as closed so implementation effort is not duplicated.

## Recommended implementation order

1. **F-01, F-02, F-03** — all cheap, pure, and protect documented fail-loud / exactness contracts; close them first.
2. **F-04, F-05** — pin the two agent-visible degradation behaviors (recovery alternatives, prompt trims).
3. **F-06** — seed the property suites so any future failure is replayable.
4. **F-07** — add calendar boundary rejects; F-08 stays documented as accepted.
5. **B-01** — clear the red baseline before claiming a green validation gate; B-02 is an environment limitation, not a code change.
