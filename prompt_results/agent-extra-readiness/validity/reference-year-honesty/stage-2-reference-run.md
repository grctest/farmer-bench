# Stage 2 — Reference run

`scripts/reference-year.ts` from a committed seed must produce a readable artifact.

## What works

`computeReferenceAttempts` (`reference-year-common.ts:22-59`) runs `runScriptedFarmYears(seed, 1, "dispatcher", undefined, {allFields:true})` for seeds `["1","2","3"]` and returns score-derived fields. `scripts/reference-year.ts:24` uses it to generate the artifact. `[runtime-probed]` `bun run reference:check` successfully recomputed all three attempts before reporting drift.

## What is broken or missing for an AI agent

Regenerating the artifact would modify a golden/reference artifact, which this audit is forbidden to do; the stale artifact is reported as a finding (F-03-01) rather than repaired here.

## How to fix it

Operator action: run `bun run reference:year` on current source, review the seed-2 economics change, and update README.md and `lat.md/validity-evidence.md` prose to match.

## Evidence

[runtime-probed] `bun run reference:check` output. [committed-artifact] `docs/reference/scripted-year-baseline.json` attempts.
