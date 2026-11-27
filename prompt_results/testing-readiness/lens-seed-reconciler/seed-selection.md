# Check 2 — Seed selection

**Verdict: CONTRADICTION. `selectLensCounterfactualSeed` grades on the fallback seed 3 because no published seed is profitable; the doc says only profitable seeds are graded.**

## Intent

`lat.md/validity-evidence.md#Counterfactual lens harness:15-19` says the harness has "a profitable-seed floor so no lens is graded on a losing seed" and that `selectLensCounterfactualSeed` "verifies profitability before grading, so losing seeds 1–2 are never selected while seed 3 is profitable". `lat.md/v6-remediation.md#Evidence and counterfactual lanes:9,11` calls seed 3 "a published-profitable seed". `lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence:35` states the opposite: seed 3 is the **fallback**, all three attempts are `profitable: false`, and the harness grades on a losing seed rather than refusing.

## Reality (source-verified)

- `src/farmbench/runner/scenario-library.ts:718` — `LENS_COUNTERFACTUAL_SEEDS = ['2', '3', '1']`, with the comment "Published counterfactual seeds ordered by verified profitability" (stale comment, since none is profitable).
- `:721` — `LENS_COUNTERFACTUAL_FALLBACK_SEED = '3'`.
- `:745-756` — `lensSeedProfitable(seed)` runs `runScriptedFarmYears(seed, 1, 'dispatcher', undefined, { allFields: true })` and resolves `result.score.profitable && result.score.profitCents > 0`, memoised in a `Map`.
- `:758-764` — `selectLensCounterfactualSeed()` tries each seed in order and returns the fallback if none clears the floor.
- `:788-827` (`runLensCounterfactual`) and `:829-839` (`runAllLensCounterfactuals`) resolve `runSeed = seed ?? (await selectLensCounterfactualSeed())`.
- `:842` — `V6_PERSONA_COUNTERFACTUAL_SEED = '3'` with the comment "Published profitable seed reused by the v6 persona lanes; never seed 1" (also stale as "profitable").
- `scripts/check-reference-year.ts:195-218` verifies lens deltas by calling `runAllLensCounterfactuals()` — which inherits the same fallback — so the checker cannot detect that grading happened on a losing seed.

## Artifact evidence (parsed)

All 120 `lensCounterfactuals` rows carry `"seed": "3"`. Given the artifact's `profitable: false` for seeds 1–3 (see [profitable-flags.md](profitable-flags.md)), seed 3 can only have been selected by the fallback at `:763`, not by the profitability test at `:761`.

## Observed effect

The selection mechanism is correctly implemented relative to the *artifact*: it tries profitability, finds none, and falls back rather than refusing. The doc claim that it "grades only profitable seeds" is false. This is a clean reconciliation result: `environmental-sales-remediation.md` is the accurate prose; `validity-evidence.md`, `v6-remediation.md`, and two comments in `scenario-library.ts` are stale.

## Classification

| Check | Class |
|---|---|
| Code tries profitable seeds before grading | guarded (logic verified) |
| Published artifact graded on a profitable seed | contradicted (all rows seed 3 fallback) |
| Doc claim "only profitable seeds graded" | wrong; artifact + code settle it |

**Runtime probe:** not run. The seed-selection conclusion is derived from source logic plus parsed artifact rows, not from executing `selectLensCounterfactualSeed`.
