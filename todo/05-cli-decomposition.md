# 05 — CLI decomposition (God-module split)

Sources: SMELL-1, SMELL-7, SMELL-8.

## Goal

Turn 1189-line `src/farmbench/cli.ts` (router + parsing + 6 store lifecycles + report/replay/
timeline/archive/verify) into a dispatch table plus one module per command, with a single
arg-parser and a single store-guard helper. No behavior change.

## Background (as-is)

- `cli.ts:95-360` (`runCli`) branches on 12+ string commands with inline dynamic imports
  (`:266-294`); `parseSeed` (`:414-441`) + `parseRunOptions` (`:444-569`, 126 lines) + inline
  `runPlayCommand` loop (`:576-614`) duplicate the `for(...){argument; value=args[i+1]; ...; i+=1}`
  shape also found in `season/cli.ts:265-270,584-589,659-664` and `providers/cli.ts:144-149`.
  The `--years` branch (`cli.ts:546-555`) tests `/^[0-9]+$/.test(value)` without checking
  `argument === '--years'`, so any numeric value to any flag is misread as years.
- Six commands (`runVerifyRun :700-748`, `runArchiveRun :801-858`, `runTimeline :928-996`,
  `runReport :1004-1062`, `runReplayDiff :1072-1125`, `runReplay :1133-1189`) repeat open →
  list → single-run-guard → `store.close(); closed=true; finally{if(!closed)store.close();}`.
  Already diverged (verify-run opens writable, others `readonly:true`).

## End state

1. `cli/router.ts` — dispatch table only (`{ 'verify-run': ..., 'archive-run': ..., replay, ... }`).
   `runCli` resolves handler, prints usage on unknown, nothing else.
2. `cli/commands/<name>.ts` — one module per command, each owning its arg spec + store usage,
   unit-testable with injected `{ openStore, writeOutput, writeError }`.
3. `cli/args.ts` — single spec-table parser used by `cli.ts`, `season/cli.ts`, `providers/cli.ts`:
   `parseArgs(args, { seed:{...}, years:{type:'int',min:1,max:100}, driver:{enum:[...]}, ... })`
   with one error vocabulary. `--years` bug fixed by construction (value bound to its flag).
4. `cli/with-single-run.ts` — `withSingleRun(dir, opts, label, fn)` helper; all six commands
   converted; `readonly:true` for every read path (verify/replay/timeline/report/diff).

## Step plan

1. Extract `withSingleRun` first (no behavior change except verify path gains `readonly` —
   assert no test depends on verify creating a DB; if one does, that test documents a bug, fix it).
   Convert commands one by one, keeping `cli.ts` re-exports so external importers do not break mid-migration.
2. Extract the spec-table parser; migrate `parseSeed` + `parseRunOptions` to it; add tests for
   unknown-flag, missing-value, overlong-seed, bad-enum, and the `--years`-numeric regression.
   Migrate `season/cli.ts` and `providers/cli.ts` parsers to the same helper (mechanical).
3. Split command modules out of `cli.ts` verbatim (move, don't refactor logic); thin `cli.ts` to
   router + HELP + `import.meta.main` guard. Keep `runCli(args, writeOutput, writeError, env)` signature.
4. Add per-command unit tests with fake store/deps (at minimum: single-run-guard 0/1/N cases,
   readonly-open assertion, diff-tick validation).

## Acceptance criteria

- [ ] `cli.ts` reduced to router + HELP + entry guard (target < 200 lines); each command in its own module.
- [ ] One arg-parser implementation shared by all three CLIs (grep shows single `parseArgs` definition).
- [ ] Six store commands go through `withSingleRun`; read paths open `readonly:true` (test asserts).
- [ ] `--years` regression test green (numeric value to another flag is not consumed as years).
- [ ] `bun run check` + `bun test` green; CLI help output byte-identical (snapshot test).

## Fidelity guardrails

- Pure reorganization: no physics, scoring, or persistence-semantics changes. Hash-affecting behavior
  must be byte-identical (help text, JSON shapes, exit codes).
- Do not touch deferred security paths beyond the `readonly` correction above (no new path
  containment, no bundle changes — those live in `deferred/security.md`).

## Risks / notes

- Dynamic `await import()` sites move with their commands; verify lazy-loading behavior unchanged
  (season/providers CLIs still load lazily).
- `verify_bundle` / `human_baseline` snake aliases and `--cellM` naming stay as-is here (normalization is task 06).
