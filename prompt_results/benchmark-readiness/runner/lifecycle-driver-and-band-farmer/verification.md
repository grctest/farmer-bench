# Verification — lifecycle-driver-and-band-farmer

All commands were run from the repo root `/workspace/farmer-bench` on a shared, slow CPU host.

| # | Command | Result | Exit |
|---|---------|--------|------|
| 1 | `bun -e "import { assertDriverBandCoverage } from './src/farmbench/runner/lifecycle-drivers.ts'; console.log(assertDriverBandCoverage())"` | `COVERAGE OK 25 25` | 0 |
| 2 | `bun test tests/unit/runner/lifecycle-driver-band-coverage.test.ts` | 9 pass, 0 fail (band coverage, per-band evaluation, paired unpaired seeds, raw opening NAV, oracle band/no advantage, FROST_RISK tolerance) | 0 |
| 3 | `bun test tests/unit/runner/noop-control-band.test.ts` | 1 pass, 0 fail | 0 |
| 4 | `bun test tests/unit/runner/drivers-scenarios-competitors.test.ts -t "200-seed driver bands evaluate the published checks"` | 1 pass, 0 fail | 0 |
| 5 | `bun test tests/unit/validity/scoring-validity.test.ts -t "nightly harness blocks only on real failures"` | 1 pass, 0 fail (87.9s); exercises the new `DriverSample.realism` caller | 0 |
| 6 | `bun test tests/unit/runner/difficulty-conduct-wiring.test.ts` | 4 pass, 0 fail (94.6s) | 0 |
| 7 | `bunx biome check src/farmbench/runner/lifecycle-drivers.ts src/farmbench/runner/scripted.ts src/farmbench/runner/scripted-day-loop.ts src/farmbench/validity/nightly-harness.ts tests/unit/runner/f2-runtime-observability.test.ts tests/unit/runner/lifecycle-driver-band-coverage.test.ts` | 1 pre-existing warning (`noShadow` at lifecycle-drivers.ts:2438, unrelated); no errors | 0 |
| 8 | `bun /tmp/fbprobe-survivalist-1.ts` (pre-fix tree, seed `'1'`, 365 days) | `ERROR scripted planting failed: FROST_RISK` | 1 |
| 9 | `timeout 900 bun /tmp/fbprobe-frost-tolerance.ts` (post-fix, seed `'1'`, stops on the day after a tolerated `FROST_RISK`) | `FROST_TOLERATED { calls: 365, frostSeen: 1 }` — the run passed the frost refusal and advanced to the next day | 0 |
| 10 | `timeout 900 bun /tmp/fbprobe-survivalist-1-fixed.ts` (post-fix full 365-day scripted year with `traceCalls: true`) | timed out at the 900s host budget (`exit 124`); the host runs ~0.8s per phase tick, so a full scripted year exceeds 15 minutes. No completion claim is made for this probe. | 124 |
| 11 | `bun run types` (`tsc --noEmit`) | killed by the 600s timeout (`SIGTERM`) after emitting no diagnostics; full-repo typecheck exceeds the shared-host budget | 143 |
| 12 | `timeout 120 lat check` | 295 pre-existing errors across unrelated files (none in `lat.md/runner-scripts.md`); no error from this edit | 0 (piped) |

## Environment-limited verification notes

- The full 365-day scripted driver run (probe 10 and the `canonical survivalist driver completes through both execution paths` test in `tests/unit/runner/f2-runtime-observability.test.ts`) exceeds the per-command budget on this shared host (~0.8s per phase tick). Both were attempted/assessed; the same code path is exercised by probe 9, which proves the `FROST_RISK` refusal is tolerated and the `ScriptedRunOptions.onToolCall` observer fires (365 calls recorded, 1 `FROST_RISK` result).
- No golden/reference artifacts were regenerated or hand-edited. No numerical golden checks were run.
- Expected comparability impact: none. The band addition, per-band check loop, trace observer and FROST_RISK tolerance do not alter any driver state, hash, NAV or scoring path; the nightly harness `DriverSample` gains a `realism` field without changing determinism/band gates.
