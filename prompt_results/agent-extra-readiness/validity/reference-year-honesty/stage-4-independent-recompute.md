# Stage 4 — Independent recompute

**Verdict: PASS source-verified.** The expected numbers are derived from the shipped driver and seed, not copied from an assertion.

**Doc intent.** Prompt: "are the numbers derived from the seed and artifact, not copied from an assertion?"

**Source-verified.** `computeReferenceAttempts` (`scripts/reference-year-common.ts:22-59`) calls `runScriptedFarmYears(seed, 1, 'dispatcher', undefined, {allFields:true})` per seed in `REFERENCE_SEEDS` (`:7,37-46`) and reads `result.score.opening.total`, `.terminal.total`, `.profitCents`, `.profitable`, `result.harvestedCropLots`, `result.finalHash` (`:49-55`). `check-reference-year.ts:29` assigns this to `expected` and iterates it (`:47`), looking up the committed record by seed (`:64-69`). Scenario and lens checks similarly re-run `runSalesMechanicScenario` (`:157`) and `runAllLensCounterfactuals` (`:202`) rather than trusting recorded values.

**Runtime-probed.** Not run (bun absent; `node scripts/check-reference-year.ts` failed on `bun:` specifier). No numeric recomputation is claimed as executed.

**Agent impact.** The recomputation design is honest; the weakness is where its verdict goes (F-03-01), not how the numbers are produced.

**Fix.** Keep as-is; consider caching attempts in a machine-readable artifact for downstream gates.
