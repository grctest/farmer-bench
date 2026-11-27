# Step 5 — Keep descriptions truthful (proposed, not applied)

Verifying spec wording against the real test bodies. No spec or test was edited.

## 5.1 Truthful-by-construction: the three new F-01 descriptions

Each proposed paragraph in step 3 was written from the actual `test(...)` names in the source:

- `canonical state invariants` — tests at `p0-canonical-persistence.test.ts:43,50,73,83,101,109,121` (hash freshness, provenance exclusion, cellM-10 parity, catalog-reference rejection, sequence ids, quantity validation, closed ledger).
- `P0 persistence invariants` — tests at `:139,193` (snapshot/timeline dedup, ledger row-digest tamper detection).
- `release verifiers and rankability` — tests at `release-verifiers.test.ts:81,94,100` (verifier-gated publish, one-run board, publish CLI refusal).

All three counts and claims match the source; no removal of coverage.

## 5.2 `${…}` template residues remain (F-05 — prior issue still open)

Descriptions containing unexpanded template fragments are meaningless as identity sentences.

| Location | Before | Proposed after |
|---|---|---|
| `lat.md/tests/unit.md:41` | `Verifies no wall-clock in engine paths: spatial/parallel + engine grid paths are clock/random free; ${f} matches ${re.source}: false.` | `Verifies no wall-clock in engine paths: spatial/parallel and engine grid source files contain no wall-clock or unseeded-randomness call.` |
| `lat.md/tests/unit-runner.md:305` | `Verifies runPhaseLoop advances exactly one day per iteration: null driver, 3 days, ${executionPath} path: ticks === days * 4; closing a reflection-quiet morning does not advance.` | `Verifies runPhaseLoop advances exactly one day per iteration: for both dispatcher and direct paths, 3 days yields ticks === days * 4; a reflection-quiet morning does not advance.` |
| `lat.md/tests/unit-persistence.md:65` | `Verifies run store persistence: migrates an unversioned store and backfills normalized snapshot rows; migrates schema version ${version} and backfills its snapshot.` | `Verifies run store persistence: migrates an unversioned store and backfills normalized snapshot rows; migrates legacy schema versions 1, 2 and 4 and backfills each snapshot.` |

Source evidence: `tests/unit/parallel-no-clock.test.ts:40-41` (regex source scan over 7 files), `tests/unit/runner/phase-ownership.test.ts:29-30` (`['dispatcher','direct']`), `tests/unit/persistence/run-store.test.ts:113-114` (`[1, 2, 4]`). All three replacements are ≤250 chars.

## 5.3 Stale `Covers … with N tests` count (F-07)

- `lat.md/tests/unit-tools.md:55`: `Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 16 tests.` The described group `describe('one-off task dispatch ()', …)` at `tests/unit/tools/delegation-supervision.test.ts:32` contains **4** tests (`:33,82,118,170`). The neighbouring leaves correctly declare 3/2/2/2/1/2 for their groups, so "16" is a whole-file count pasted into a per-describe field.
- **Proposed after:** `Covers [[tests/unit/tools/delegation-supervision.test.ts]] with 4 tests.`
- Caveat: a naive per-file recount is unsafe. `tests/integration/providers-live.test.ts` declares 2 but has 0 literal `test(` calls because both use `test.skipIf(...)` (`:52,:73`); `test.each`/loop-generated cases also break literal counting. Recompute per described group, not per file, and leave integration's 2 untouched.

## 5.4 Malformed headings (F-09)

- Stray `/`: `lat.md/tests/unit-engine.md:807` `## / chains data, walking and season orchestration` (paired ref `tests/unit/engine/events-chains-e.test.ts:239` → `// @lat: [[unit-engine#Engine unit tests#/ chains data, walking and season orchestration]]`); `:1945` `## / action-tool execution` (paired ref `tests/unit/engine/negotiation-options-marketing.test.ts:341` → `// @lat: [[unit-engine#Engine unit tests#/ action-tool execution]]`). Proposed: strip the leading `/` from heading **and** paired ref atomically. Do not confuse these with the distinct `ecosystem action-tool execution` ref at `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts:238`.
- Empty `()` suffixes: 24 headings end in ` ()` — 6 in `unit-engine.md` (`:2589,2595,2601,2607,2613,2619`), 17 in `unit-tools.md` (`:51,57,63,69,75,81,87,165,171,177,183,189,195,201,207,213,219`), 1 in `unit-runner.md` (`:165`). These mirror literal `()` in describe names. Proposed: strip ` ()` from the heading **and** the paired `@lat:` target in the same change (e.g. `unit-tools.md:51` ↔ `tests/unit/tools/delegation-supervision.test.ts:32`; `unit-runner.md:165` ↔ `tests/unit/runner/livestock-flows-e.test.ts`). Keep `§B…`/`§E…` plan labels unchanged.
- Prior low-severity heading/description mismatches in `lat.md/tests/unit-providers.md:21,45` were not re-confirmed as material in this pass; leave unless a future edit touches them.

## 5.5 No weakening

Every proposal above is a wording/count/heading correction. No test, assertion, seed, fixture, or spec coverage is deleted. After 5.2–5.4, re-run the spec inventory and coverage scans to confirm 785+ leaves still have exactly one ref.
