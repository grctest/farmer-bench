# Prompt: The scoring-policy-hash farmer

Audit of FarmBench agentic readiness under one lens: **scoring identity is bound into sealed result provenance and public artifacts must not disclose seeds**. Re-derived from current source and fixed-seed (`--seed 1`) runtime probes; findings F1–F8 fixed and re-verified on 2027-01-01.

## Verdict

**Pass — all findings fixed; this slice is launch-ready.**

- `SCORING_POLICY_HASH` (v6) binds `SCORING_POLICY_VERSION`, both haircut tables (`FORCED_LIQUIDATION_HAIRCUTS` and holding-at-par), the outcome→basis rule and the quality-basis constants, and feeds sealed provenance and V1 fairness. The hash reconstructs exactly (`probe-01`, `probe-04`).
- The production sealing path works end-to-end: `NavBreakdownSchema` now declares `fieldTileNavCents` and `npcCapacityAdjustmentCents`, so `scoreFarmRun` → `createRunResultRecord` → `finishManagedRun` seals a real seed-1 run (`probe-03`, `probe-06`), and the deterministic `run` driver persists the same sealed card shape (`src/farmbench/cli/commands/run.ts`, regression assertion in `tests/unit/cli/args.test.ts`).
- The agent can see the scoring identity it optimizes under: `get_observation`, `get_nav_breakdown` and `get_validity_status` publish `{version, hash, outcomeBasis, forcedHaircuts}` (`probe-01`), and `get_nav_breakdown` prices against the run's immutable opening state so its holding/forced marks equal `scoreFarmRun` (`probe-01` `navAuthority.matches: true`).
- The safety helpers fail closed: `verifySealedRunResultRecord` rejects tampered fields, `loadRunResultRecords` rejects cards sealed under a foreign scoring policy, and `assertPublicArtifactDisclosesNoSeed` rejects an empty seed set and short seeds collide only as complete JSON tokens (`probe-03`, `probe-04`, `probe-05`).

## Evidence summary

| Stage | Check | Evidence class | Result |
|---|---|---|---|
| 1 Orientation | policy hash/version/haircuts visible to agent | runtime-probed (`probe-01`) | pass — all three tools expose `scoringPolicy` |
| 2 Scoring run | seed-1 scoring on authoritative function; NAV tool authority | runtime-probed (`probe-01`, historical `probe-02`) | pass — `probe-01` NAV matches `scoreFarmRun` (22,151,886c) |
| 3 Policy identity | hash binds version, both haircut tables, quality basis | runtime-probed (`probe-01`, `probe-04`) | pass |
| 4 Seal | sealed record carries scoring identity | runtime-probed (`probe-03`, `probe-06`) | pass — schema accepts real score, production attempt completes |
| 5 Tamper probe | tampered sealed record rejected | runtime-probed (`probe-03`) | pass |
| 6 Version binding | version change alters sealed identity; gates catch it | runtime-probed (`probe-04`) | pass — ingest pin (`assertResultRecordScoringPolicy`) and V1 fail closed |
| 7 Seed-disclosure probe | leaked seed rejected; empty set fails closed; short seeds safe | runtime-probed (`probe-05`) | pass |
| 8 Evidence and settlement | identity travels with results; seeds stay out | runtime-probed (`probe-06`) | pass — attempt sealed and manifest completed |

Anchors checked: 7/7 source symbols resolve; 3/3 `lat.md` references resolve; pinned helpers have live callers.

### Verification commands

- `bun test tests/unit/scoring-policy-identity.test.ts` → 4 pass, 0 fail.
- `bun test tests/unit/runner/results.test.ts tests/unit/validity/scoring-validity.test.ts` → 31 pass, 0 fail.
- `bun test --timeout 60000 tests/unit/persistence/run-manager.test.ts` → 4 pass, 0 fail.
- `bun test tests/unit/cli/args.test.ts -t "parses known flags and defaults"` → 1 pass (parser prefix); the 365-day scored-run persistence test was not executed to honor the no-365-day-sweep rule.
- `bun x biome check tests/unit/scoring-policy-identity.test.ts tests/unit/cli/args.test.ts` → clean.
- Probes `probe-01`, `probe-03`, `probe-04`, `probe-05`, `probe-06` re-run at seed 1 (exit 0) and recorded under `probes/`.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-scoring-run.md](02-scoring-run.md)
- [03-policy-identity.md](03-policy-identity.md)
- [04-seal.md](04-seal.md)
- [05-tamper-probe.md](05-tamper-probe.md)
- [06-version-binding.md](06-version-binding.md)
- [07-seed-disclosure-probe.md](07-seed-disclosure-probe.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)
- `probes/` — fixed-seed probe source and recorded output

## Method

- Evidence classes: `runtime-probed` where a probe output is cited; `source-verified` where a symbol/caller chain is cited.
- Probes are fixed to seed `1` and use only in-process/public surfaces; no live model provider was invoked (`MockProvider` only for the production-attempt probe).
- Probe scripts live under `probes/` and can be re-run with `bun <script>`.

