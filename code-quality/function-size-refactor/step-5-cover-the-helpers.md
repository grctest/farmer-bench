# Step 5 — Cover the helpers

The prompt requires extracted branches to gain unit coverage while existing `// @lat:` spec backlinks stay intact. `CONTRIBUTING.md:4` is explicit: "A task is done only when its **Acceptance** is demonstrated by a test, not by inspection." `lat.md/testing.md#Test specifications` explains the enforcement: each top-level `describe` carries one `// @lat:` backlink, and `lat check` fails on an unreferenced spec or dangling code reference.

## 5.1 Existing suites to extend (verified backlinks)

| Module to extract | Test file | Existing backlink | Spec section |
|---|---|---|---|
| `engine/agronomy.ts` | `tests/unit/engine/agronomy.test.ts:24` | `[[unit-engine#Engine unit tests#agronomy system]]` | `lat.md/tests/unit-engine.md:51` |
| `engine/livestock-tick.ts` | `tests/unit/engine/livestock.test.ts:11` | `[[unit-engine#Engine unit tests#livestock]]` | `lat.md/tests/unit-engine.md:1699` |
| `engine/bees.ts` | `tests/unit/engine/bees.test.ts:24` | `[[unit-engine#Engine unit tests#pollination]]` | `lat.md/tests/unit-engine.md:111` |
| `engine/tick.ts` (order guard) | `tests/unit/engine/tick.test.ts:15` | `[[unit-engine#Engine unit tests#tick orchestrator]]` | `lat.md/tests/unit-engine.md:2673` |
| `runner/dispatcher.ts` | `tests/unit/runner/dispatcher.test.ts:20` | `[[unit-runner#Runner unit tests#tool dispatcher]]` | `lat.md/tests/unit-runner.md:93`, `:453` |
| script tooling (if gate itself is tested) | `tests/unit/scripts/security-release.test.ts:15` | `[[unit-scripts#Script unit tests#security and release checks]]` | `lat.md/tests/unit-scripts.md` |

Related suites already available for regression coverage: `tests/unit/engine/agronomy-environment-depth.test.ts`, `tests/unit/engine/calibrated-agronomy.test.ts`, `tests/unit/engine/livestock-depth-e.test.ts`, `tests/unit/engine/w6-livestock-environment.test.ts`, `tests/unit/engine/bees-w7-environmental.test.ts`, `tests/unit/engine/tick-completeness.test.ts`, `tests/unit/engine/observe-cache.test.ts`, `tests/unit/runner/invoke-batch-rollback.test.ts`, `tests/unit/runner/dispatcher-payload.test.ts`, `tests/golden/*`.

## 5.2 Tests to add per helper (proposed, not written)

### Storage tool `invoke`
- For each extracted action helper, a table-driven test asserting the same code and `data` object as the pre-refactor branch for: `prep_bin` success + each validation rejection, `dry_batch` success + `CAPACITY_EXCEEDED`, `aerate`, `move`, and default `estimate` including `NON_GRAIN_STORAGE_PROFILE` with `redirect: ['store_root_crop']`.
- Assert that `prepBin` posts exactly one balanced ledger entry (`storage` debit / `cash` credit) and that `state.finance.cashCents` equals ledger cash afterwards.
- Assert the `estimate` response key order via `Object.keys(result.data)` against a frozen array; this guards prompt fingerprint stability.

### Agronomy system
- `resolveAgronomyInputs` returns identical weather/flags when called twice with the same state/context (single regime resolution).
- `applyCropStressAndKillGates` is pure: same inputs → deep-equal outputs, no mutation of `field`.
- Per-field helper preserves field order and `nextWorkOrderNumber` sequencing: build a two-field state and assert notice ids and order numbers match the current integrated run.
- `postBurstPipeRepairs` posts one balanced entry per burst field, bounded to one per field-year.
- Regression: `standard` ruleset with no grid fields — terminal canonical hash and NAV unchanged after extraction.

### Livestock tick
- `applyDairyLactationNight` receives explicit draw inputs: same inputs → identical mastitis/SCC and ledger; different `day` → different result on the `mastitis` stream address.
- Fixed-seed `--seed 1` golden comparison of herd state, notices array (order included), and ledger before vs after extraction.
- `resolveFoxRaid` preserves the `PREDATOR_PROOFED` vs `FOX_RAID` notice ordering and head arithmetic.
- Assert the ordered delta merge reproduces the current `HerdState` exactly for a representative herd with calving, discipline notices, and dry-off.

### Dispatcher
- Guard-order tests: a call that violates several guards simultaneously must still return the code of the *first* guard (e.g. round budget beats non-serializable args).
- Idempotency: with a fixed `callId`, a rejected call is recorded exactly once and a replay returns the same envelope (`lat.md/tools.md#Dispatcher sessions`).
- 3-strike lock: two unknown-tool calls increment `failureCounts`; the third returns `LIMIT_REACHED` with `lockedUntilPhase: 'next phase'`.

### Reporting and tool dispatchers
- Snapshot the slice order and key sets of `buildObservationContext` for a fixture state with active events, incidents, and compound factors; deep-equal after extraction.
- Action-table exhaustiveness: for each dispatcher, assert every previously handled action string maps to a helper and returns the legacy code; add a compile-time check that the action union and table keys agree.

## 5.3 Backlink rules for the implementation pass

- Keep exactly one `// @lat:` comment per test group's top-level `describe`; do not duplicate a ref onto every test.
- If a new test group is created for a helper that has no existing spec, add a leaf section to the matching `lat.md/tests/**` file with a leading descriptive sentence (≤250 chars) and reference it once from the test. Because those spec files carry `lat: require-code-mention: true`, an unreferenced leaf is a `lat check` failure.
- Note: `lat check` is currently red for unrelated pre-existing reasons (see [step-6-validation.md](step-6-validation.md)); a new backlink cannot be validated until those are triaged by their owners. Do not edit those links as part of this refactor.
- There is currently no unit spec for `scripts/check-function-length.ts` in `lat.md/tests/unit-scripts.md`. If the implementation pass wants to pin the gate's rule itself, add one new leaf spec there plus exactly one `// @lat:` comment at the test; otherwise rely on `bun run function-size` as the gate evidence.

## 5.4 Acceptance checklist for a future implementation

- [ ] Every extracted helper has at least one direct assertion, not only coverage through its caller.
- [ ] All existing `// @lat:` comments in touched test files are unchanged.
- [ ] Golden fixtures unchanged (no `Golden-Update: true` trailer needed).
- [ ] `bun run function-size`, `bun run golden`, `bun run reference:check`, and the full test suite pass.
