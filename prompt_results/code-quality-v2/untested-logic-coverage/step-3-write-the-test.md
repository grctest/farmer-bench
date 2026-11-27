# Step 3 — Write the tests

Proposed test bodies only (text). No test file or spec was created.

## T-01 — `persistScoredRun` success and failure paths

Spec additions (text): in `lat.md/tests/unit-cli.md`, under `## cli args`, add a leaf `## scored run persistence from the CLI` with a one-sentence description ("Verifies that a scripted CLI run writes its score and archive and that a storage failure is disclosed as a warning without changing the exit code."). Attach `// @lat: [[unit-cli#CLI unit tests#scored run persistence from the CLI]]` at the test.

Test outline in `tests/unit/cli/run-command.test.ts`:
```
test('scripted run persists snapshot, score, manifest and archive', async () => {
  const dir = makeTempRunDir();            // environment map, injected sinks
  const code = await runRunCommand(
    ['--seed','1','--driver','scripted_farm_year','--years','1'],
    out, err, environmentWithDataDir(dir),
  );
  expect(code).toBe(0);
  expect(out.join('')).toContain('"score"');
  expect(listFiles(dir)).toEqual(expect.arrayContaining([
    expect.stringContaining('manifest'), expect.stringContaining('archive'),
  ]));
});
test('storage failure is a warning, not a changed exit code', async () => {
  // inject an environment whose data dir cannot be created
  expect(code).toBe(0);
  expect(err.join('')).toContain('scored run persistence failed');
});
```
Assert exact result-code strings from `run.ts:316-321`, not substrings of prose.

## T-02 — `applyHarvestCompletion` branches

Spec: new leaf under `lat.md/tests/unit-engine.md` — `## harvest completion branches`, one-sentence description covering cover termination, stone damage and ordered postings. One `// @lat:` per test at the case it covers.

Test outline: build minimal `FarmState` + `WorkOrderState` fixtures for (a) `cover_mix` termination, (b) stone-sensitive crop with `seed: '1'` and a rock trap engaged, (c) non-harvest order must throw `TypeError` (`:1450-1462`). Assert the three ledger postings appear in the order of :2462/:2494/:2515 and that conditional spread keys at :1745/:2318 are present only when expected.

## T-03 — `invokeToolCore` guard order

Spec: add `## dispatcher guard order` under `lat.md/tests/unit-runner.md`. Tests step through: round budget, JSON parse, `MAX_ARGS_BYTES`, unknown tool + 3-strike lock (`LIMIT_REACHED`), external-labor gate, `dry_run` preview — asserting the exact code returned at each stage and that a cached idempotency result is not re-charged. Do not relocate existing dispatcher `@lat:` comments.

## T-04 — season validation

Add two assertions to the existing season suite: `maxParallelRuns = 0` and `daysPerAttempt = 0` each throw `RangeError` before any adapter is resolved (`orchestration.ts:178-186`). Keep the existing `@lat:` on the describe block.

## Type guards

Each file ends with a `Compile-time type contracts` block — see [step-4-add-type-guards.md](step-4-add-type-guards.md).
