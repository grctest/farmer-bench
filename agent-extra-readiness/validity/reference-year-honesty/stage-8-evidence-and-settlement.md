# Stage 8 — Evidence and settlement: is recomputation observable and decision-gating?

## Persona probe through the public tool surface

`--seed 1` dispatcher probe (`createRun({seed:'1'})` → `createSession(run)` → `invokeTool(...)`):

```
{ "seed": "1",
  "openingNavCents": 26586000,
  "observeOk": true,                 // get_observation
  "endPhaseCodes": ["OK","OK","OK","PHASE_NOT_ALLOWED"],
  "dayAdvanced": 2,
  "terminalNavCentsProbe": 26573305 }
```

The fourth `end_phase` is rejected because Night is non-interactive — this is the documented phase gate in `lat.md/simulation#Phase clock` (`invokeToolCore` rejects mutations with `PHASE_NOT_ALLOWED`). The CLI `run --driver scripted_farm_year --seed 1` advanced a full year and settled `harvestedCropLots: 1`, `cropSaleRevenueCents: 439926`, `collectedEggLots: 364`, `livestockSalesRevenueCents: 496332`, terminal NAV `20951406` — matching the committed artifact.

So a fixed-seed 365-day year is really executed through tools, and the numbers the check compares are produced by that execution. Recomputation is **not cosmetic** at the simulation/settlement layer.

## Is the verdict a gating status?

`lat.md/validity.md#Publication gates` says V1–V9 decide whether a run may join a leaderboard and are evidence-driven. The live chain:

`src/farmbench/validity/gates.ts#ReferencePolicyEvidence` (line 110) → `ValidityEvidence.v5` (line 156) → `evaluateValidityGates` (line 182) → `validityReleaseReport` (line 238) → `scripts/validity-gates.ts:105,175,293`.

But `ReferencePolicyEvidence` is `{ ticks, navCents, viable }`, and `evaluateReference` (lines 387-400) checks only `ticks === 1460`, finite NAV and `viable`. No caller anywhere supplies `referencePolicy`: the only assignment is `evidence.ts:67-69` (`v5: input.referencePolicy`) inside `buildValidityEvidence`, and no caller passes it. `collectAutomatedValidityEvidence` (`evidence.ts:108-130`) auto-populates only V6, V7 and V9.

Observed `bun scripts/validity-gates.ts --self-check`:

```
"release": { "publishable": false, "results": [
  ...
  {"id":"V5","name":"Farm feasibility","pass":false,
   "evidence":"required evidence was not supplied"},
  ...
]}
"pass": true
```

Note the self-check's own `pass:true` is computed from metamorphic/exploit/capability/performance checks (lines 186-193), not from `release.publishable`; exit code is 0 despite the non-publishable report.

Combined with Stage 7's release probe (no `reference:check`, no `validity:gates`), the drift verdict exists only as console output/exit code from `check-reference-year.ts`. It never becomes a gating status in `validity-gates.ts` or `release.ts#runReleaseWorkflow`.

## What works

- The underlying season executes and settles real state through the public dispatcher and the tool surface.
- Recomputation matches the committed artifact exactly for all three seeds.

## What is broken or missing

- V5 is a different "reference policy" (clock horizon/finite NAV/viable) with no live supplier, and it is not the reference-year artifact check.
- The drift verdict is not surfaced as evidence to any publish decision; `runReleaseWorkflow` can report `ok:true` while reference-year drift exists.
- `--self-check` reports `pass:true` while `release.publishable:false`, which is easy to misread as publication approval.

## How to fix

- Add a `referenceYear` section to `ValidityEvidence` populated by `collectAutomatedValidityEvidence` from `readReferenceArtifact` + `computeReferenceAttempts`; evaluate it in `evaluateValidityGates` so drift fails a gate.
- Make `--self-check` report `release.publishable` explicitly or exit non-zero when a release decision is requested; keep the harness `pass` separate and clearly named.
- Add `reference:check`/`validity:gates --collect` to `RELEASE_COMMANDS` and require their execution in `release-check.ts`.
