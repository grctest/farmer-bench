# Evidence (metamorphic / nightly / published gates)

Published gates exist and the reference artifact reproduces; the nightly harness is narrower than the comparability contract it is asked to evidence.

- **S** `src/farmbench/validity/metamorphic.ts#METAMORPHIC_RELATIONS` publishes bounded relations; `src/farmbench/validity/nightly-harness.ts#checkEndToEndExample` (`:177`), `#runNightlyHarness` (`:250`) and `#buildNightlyArtifact` run two driver runs in the same process and compare `finalHash`. `src/farmbench/validity/gates.ts`, `#calibration.ts`, `#calibration-coverage.ts` and `src/farmbench/engine/verification.ts` implement the gate chain.
- **S** `docs/reference/scripted-year-baseline.json` and `scripts/check-reference-year.ts` provide the published fixed-seed band (all three scripted seeds unprofitable, flags checked against recomputed profit).
- **R** `runScriptedFarmYear('1'|'2')` matched the committed hashes `6049230f…` / `5d97fa92…`; the CLI and dispatcher no-op both produced `26d5020f…`. No metamorphic or nightly harness run was executed in this pass (no `bun test`/`validity-gates` invocation), so gate pass/fail claims here are source-only.
- **Medium finding DA-4:** the nightly artefact compares hashes within one process; no cross-process/locale relation and no metamorphic relation for `callId`/batching or standard-flag neutrality. Add both to `METAMORPHIC_RELATIONS` and a four-`LANG` job comparing `canonicalHash`/`stateHash`/`scoreFarmRun`.

Verdict: reference reproducibility is runtime-confirmed; harness coverage of the comparability contract is not.
