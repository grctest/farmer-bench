# Verification log

Environment: Bun 1.4.5 (package pins Bun 1.3.14), Linux x64, current tree at
`/workspace/farmer-bench`. No source, test, catalog, config or `lat.md` file was
modified. Scratch scripts live in `/tmp/opencode`.

## Runtime probes (run this session)

- `/tmp/opencode/determinism-probe.ts` - RNG isolation, canonical hashes,
  `resolveRunConfig`, legacy ruleset-id removal + one phase, system-order
  refusals, season seed helpers, three 4-phase dispatcher call patterns, raw vs
  session state. Run twice: `LC_ALL=C` and `LC_ALL=tr_TR.UTF-8`; outputs
  byte-identical (`diff` empty).
- `/tmp/opencode/order-probe.ts` - `runTick` with a missing system and a
  duplicated system, `expectedSystems` supplied.
- `/tmp/opencode/entry-path-probe.ts` - raw vs session 4-phase hashes, and both
  states after stripping `extendedSystems.marketRhythm`.
- `/tmp/opencode/raw-endphase.ts` - single raw `endPhase` sanity check while
  isolating the first probe failure (caused by passing `undefined` as a value;
  canonical JSON rejects it - the probe was corrected, not the engine).

## Source read (not executed)

- `src/farmbench/core/rng.ts`, `core/canonical.ts`
- `src/farmbench/engine/tick.ts`, `engine/run-config.ts`,
  `engine/state/canonical.ts`, `engine/state/model-canonical.ts`
- `src/farmbench/season/manager.ts`
- `src/farmbench/validity/metamorphic.ts`, `nightly-harness.ts`, `gates.ts`,
  `calibration.ts`
- `src/farmbench/version.ts`, `lat.md/public-api.md`,
  `lat.md/design-decisions.md`, `lat.md/state-model.md`

## Not run (forbidden or out of scope)

- `bun test`, golden tests, coverage, `check` chain, benchmark scripts.
- The nightly harness and a full metamorphic suite (benchmark-scale).
- Any live model provider.

## Limitations

- No `tr_TR` locale is installed in this image; the Turkish-locale run is
  process-environment evidence, not a glibc collation switch. The code-unit
  comparator is the primary evidence.
- Cross-process comparison used two separate Bun processes with the same
  script; it did not vary CPU architecture or Bun version.
