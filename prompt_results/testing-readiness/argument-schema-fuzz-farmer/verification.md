# Verification - argument / schema fuzz farmer

## Method

- Read `lat.md/tool-domains.md`, `lat.md/tools.md`, `lat.md/error-model.md`,
  `lat.md/public-api.md`, `lat.md/runner-internals.md`, `lat.md/tool-catalog.md` (plus the
  rest of the non-test graph) and root `README.md`.
- Read the listed modules: `tools/input-schema-fallbacks.ts` (+ JSON), `runner/tool-validation.ts`,
  `tools/registry-types.ts`, `tools/registry.ts`, `tools/tool-codes.ts`,
  `runner/dispatcher.ts`, `api-manifest.json`, `public/ops-runner.ts`, `core/errors.ts`,
  and the `tools/registry/` + `tools/livestock/` surfaces.
- Three targeted runtime probes (no test suite, benchmark or provider), Bun 1.4.5:
  - `/tmp/opencode/probe-fuzz.ts` - registry census, per-tool argument sweep, aliases,
    codes, envelopes, dispatcher limits;
  - `/tmp/opencode/probe-fuzz2.ts` - correctly typed alias residue, dry-run acceptance,
    three-strike lock, tool code literals, availability;
  - `/tmp/opencode/probe-fuzz3.ts` - rollout report, strict-schema mode, required
    alternatives, closed-schema census.

One Bun process crashed with a JSC `abort()` during a run under concurrent machine load;
the identical script succeeded on retry. That is a Bun runtime crash, not a FarmBench
result, and no FarmBench code was implicated.

## Commands

```sh
cd /workspace/farmer-bench
bun /tmp/opencode/probe-fuzz.ts
bun /tmp/opencode/probe-fuzz2.ts
bun /tmp/opencode/probe-fuzz3.ts
```

## Observed

- probe-fuzz: registry census and every check passed after correcting two probe
  expectations (canonical `NOT_FOUND` rather than the legacy `UNKNOWN_TOOL`; the lock test
  was polluted by an earlier phase auto-close, so it moved to a fresh session).
- probe-fuzz2: 9/9 passed (alias residue 0, dry-run accepted, strike lock, validation
  failures not locked, long id no crash, code literals registered, availability subset).
- probe-fuzz3: rollout report `{total:517, hand-written:85, generated:432, permissive:0}`;
  513/517 closed schemas; required alternatives named.

## Not probed

- No `bun test`, coverage, golden or benchmark run (forbidden by the brief).
- No live model provider.
- No exhaustive per-tool handler execution (the sweep validates the boundary and samples
  real dispatch on one session); handler-level behavior is covered by the source read.
