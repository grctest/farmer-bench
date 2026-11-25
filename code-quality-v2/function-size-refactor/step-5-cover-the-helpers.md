# Step 5 — Cover the helpers (test plan, text only)

No tests were added or modified. This step records the existing `// @lat:` spec backlinks that extracted helpers must keep and the gaps to close when implementation is authorized. `lat.md/testing.md#Test specifications` requires `require-code-mention: true`: each leaf spec needs exactly one code backlink, and duplicated refs or dangling links fail `lat check`.

## 5.1 Existing backlinks verified in current source

Source files (grep `@lat:`):

| File | Count | Example |
|---|---:|---|
| `src/farmbench/tools/registry/storage.ts` | 1 | `:225` → `[[tool-catalog#Tool catalog#Markets and logistics]]` |
| `src/farmbench/tools/registry-work-order-planting.ts` | 1 | `:187` → `[[tool-domains#Tool domains#Work-order tools]]` |
| `src/farmbench/tools/registry-work-order-activation.ts` | 1 | `:58` → `[[tool-plumbing#Tool plumbing#Work-order variants]]` |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts` | 1 | — |
| `src/farmbench/engine/bees.ts` | 1 | `:275` → `[[livestock#Livestock and apiary#Apiary]]` |
| `src/farmbench/engine/agronomy.ts` | 2 | — |
| `src/farmbench/engine/livestock-tick.ts` | 1 | `:490` → `[[livestock#Livestock and apiary#Herds]]` |
| `src/farmbench/engine/observe-views.ts` | **0** | no source backlink; contract reached via `lat.md/design-decisions.md#Hash order` |
| `src/farmbench/runner/scripted.ts` | 1 | `:122` → `[[runner-scripts#Scripted runs and runners#Scripted farm driver]]` |
| `src/farmbench/providers/session.ts` | 3 | — |
| `src/farmbench/persistence/run-store.ts` | 5 | — |
| `src/farmbench/runner/dispatcher.ts` | 3 | `simulation.md#Phase clock` cites `#invokeToolCore` |

Test files (grep `@lat:`):

| Test | Backlink |
|---|---|
| `tests/unit/engine/agronomy.test.ts:24` | `[[unit-engine#Engine unit tests#agronomy system]]` |
| `tests/unit/engine/livestock.test.ts:11` | `[[unit-engine#Engine unit tests#livestock]]` |
| `tests/unit/engine/bees.test.ts:25` | `[[unit-engine#Engine unit tests#pollination]]` |
| `tests/unit/engine/tick.test.ts:15` | `[[unit-engine#Engine unit tests#tick orchestrator]]` |
| `tests/unit/runner/dispatcher.test.ts:20` | `[[unit-runner#Runner unit tests#tool dispatcher]]` |
| `tests/unit/runner/scripted.test.ts:9` | `[[unit-runner#Runner unit tests#scripted whole-farm run]]` |
| `tests/unit/providers/session-day-loop.test.ts:29` | `[[unit-providers#Provider unit tests#provider session day loop]]` |
| `tests/unit/persistence/run-store.test.ts:28` | `[[unit-persistence#Persistence unit tests#run store persistence]]` |

All of these must remain untouched by a future extraction; keep each `// @lat:` adjacent to the test it covers (not at file top).

## 5.2 Gaps

1. **No storage unit test file exists.** Glob `tests/**/*storage*.ts` returned "No files found" (and `tests/unit/tools/storage.test.ts` does not exist). `storage.ts#invoke` is the closest function to the gate (9-line headroom) and has no dedicated backlinked suite to host helper tests. Proposed fix: add a leaf spec under `lat.md/tests/unit-tools.md` (or the existing tool spec file) with a leading sentence, then exactly one `// @lat:` comment per new test. Do not create free-floating tests.
2. **No `check-function-length.ts` spec.** As the prior audit noted, `lat.md/tests/unit-scripts.md` has no spec for the gate; a repo-wide search finds the script only in `lat.md/scripts-and-tooling.md`, `lat.md/testing.md`, and caches. Proposed fix: add one leaf spec with a one-sentence description and one code mention if the gate's measurement rule is to be pinned.
3. **Zero helper implementations means zero helper tests.** All 19 proposed helper names have 0 occurrences in `src/` (step 3.0). There is nothing to cover yet; the plan below is prospective.
4. `observe-views.ts` has **no** `@lat:` comment; if helpers are extracted there, either attach backlinks to the new module-private helpers (one per spec) or keep coverage in existing observation suites — do not duplicate refs.

## 5.3 Proposed tests per extraction (one `@lat:` per test)

- Storage helpers → result codes and guard ordering for `prep_bin`, `dry_batch`, `aerate`, `move`, and the default estimate key-presence contract (`grainHandlingProfile` / `cropFuelGallonsRange` absent or present, `wetHoldingWindow`).
- Planting helpers → `UNKNOWN_FIELD`/`UNKNOWN_CROP`/`UNPRICED_CROP` early returns; transactional invariant that a rejected proposal leaks no `flagged` records (`planting.ts:852`).
- Bees helpers → fixed-seed (`--seed 1`) assertions for queen failure at days 1/120/240, spray drift with siting, and winter survivors; assert identical terminal hash and `removedColonyIds`.
- Livestock helper → fixed-seed mastitis/SCC equality with the draw at `:625-636`; assert notices and ledger posting order.
- Agronomy helpers → standard-ruleset fixed-seed terminal hash unchanged; assert grid tail remains last (a regression test can assert the system order via `assertSameSystemSet`).
- Dispatcher helper → each guard's error code and idempotency record; especially the new external-labor guard at `:967-979` and the 3-strike lock at `:940-963`.
- Scripted helper → `--seed 1` whole-run result object and non-enumerable `finalState`.

## 5.4 Constraint

Per the prompt's scope guardrails, do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs. All test additions would go under existing `tests/unit/**` suites with matching `lat.md/tests/**` specs.
