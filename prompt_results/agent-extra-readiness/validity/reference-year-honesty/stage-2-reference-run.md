# Stage 2 — Reference run

**Verdict: PASS source-verified; runtime probe blocked.**

**Doc intent.** Prompt: "does `scripts/reference-year.ts` from a committed seed produce a readable artifact containing those fields?"

**Source-verified.** `scripts/reference-year.ts:14,24` calls `computeReferenceAttempts()` and destructures `{ years, attempts }`; `:72-74` writes to `REFERENCE_OUTPUT` (`docs/reference/scripted-year-baseline.json`, defined at `reference-year-common.ts:8-14`) with `JSON.stringify(artifact, null, 2)`. `computeReferenceAttempts` (`:22-59`) runs `runScriptedFarmYears(seed, years=1, 'dispatcher', …{allFields:true})` for `REFERENCE_SEEDS = ['1','2','3']` (`:7,37-46`) and maps `result.score` into `outcome`, `openingNavCents`, `terminalNavCents`, `profitCents`, `profitable`, `harvestedCropLots`, `finalHash` (`:47-56`). `package.json:31` exposes it as `reference:year`.

**Runtime-probed.** Not executed. `node scripts/reference-year.ts` would import runner modules containing `bun:` specifiers and fail in this environment; no artifact was regenerated and no existing golden artifact was modified.

**Agent impact.** The generation path is deterministic from committed seeds; the agent cannot invoke it through tools (scripts only).

**Fix.** None to the generator; focus on gating (F-03-01) and artifact validation (F-03-03).
