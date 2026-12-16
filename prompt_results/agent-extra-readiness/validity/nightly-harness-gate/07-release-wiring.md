# Stage 7 - Release wiring

## Does `runReleaseWorkflow` run the nightly gate, or only check a script exists?

**It runs it (source-verified).** `RELEASE_COMMANDS` contains

```
{ name: 'nightly-gate', command: ['bun','run','validity:gates','--','--nightly','--require-minimums','--out','dist/nightly-report.json'] }
```

(release.ts:170-182), and `runReleaseWorkflow` executes every entry, stopping on
a nonzero exit (release.ts:290-301).

## Does a blocked nightly artifact abort the release?

- If `validity:gates --nightly --require-minimums` exits 1, the step records
  `exitCode: 1`, `blockedBy = 'nightly-gate'`, `result.ok` is false, and
  `writeReleaseJson` refuses to write (release.ts:452-467, 313-330).
- It runs **after** the `validity-publish` step. But since V11 is also evaluated
  inside that publish step through `createProductionVerifiers`'s
  `verifyNightly` hook (production-verifiers.ts:113-115; gates.ts:479-494), a
  blocked nightly blocks publish too. The separate step is a second, redundant
  execution.
- The nightly artifact is *not* passed with `--check`, so no baseline comparison
  happens (stage 5).

## Assessment

Wired and blocking; redundant and baseline-blind.
