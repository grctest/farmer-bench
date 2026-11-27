# Check 4 — Terminal hashes

**Verdict: GUARDED pairwise; OBSERVATION cross-lens. Every recorded pair has distinct careful/control hashes, but only 62 unique hash pairs exist across all 120 lens rows.**

## Intent

`lat.md/validity-evidence.md#Counterfactual lens harness:17` says `runLensCounterfactual` asserts "differing terminal hashes" for each pair and that `scripts/check-reference-year.ts` fails on any drift. `lat.md/v6-remediation.md#Evidence and counterfactual lanes:11` says both terminal hashes travel with each result "so a replay can detect drift". The prompt requires replayed hashes to match the published artifact exactly.

## Artifact evidence (parsed, not replayed)

`docs/reference/scripted-year-baseline.json#lensCounterfactuals`:

- 120 rows; **120/120 rows have `carefulHash != controlHash`** (pairwise distinctness holds).
- `carefulHash`: 40 unique values; `controlHash`: 42 unique values.
- Distinct `(carefulHash, controlHash)` pairs: **62 of 120**. The most reused careful hash appears in 15 rows; others in 13, 11, 10 and 8 rows.
- Example first row: careful `15228a5a3389…`, control `ab4459e3ec51…`, `deltaCents: 54,392`.

## Source verification

- `src/farmbench/runner/scenario-library.ts:795-806` runs the `environmental_steward` / `environmental_neglect` lifecycle drivers for one lens and seed; `:822-823` stores `careful.finalHash` and `control.finalHash`.
- `src/farmbench/validity/counterfactual.ts#labelCounterfactualExperiment` requires the retained official archive hash to match (per `lat.md/validity-evidence.md#Automated evidence assembly:54`), so evidence cannot be relabelled onto a different archive.
- `scripts/check-reference-year.ts:202-217` calls `runAllLensCounterfactuals()` and checks each recorded lens for drift; with no Bun runtime available, this check was **not executed** here.

## Observed effect

- Pairwise hash distinctness is intact — each lens's careful and control arms ended in different states.
- Cross-lens hash reuse means 58 lens rows do not have a unique terminal-state pair. This is consistent with the documented proxy policy (`lat.md/validity-evidence.md#Counterfactual lens harness:19`: advisory-only mechanics "are represented by the nearest priced proxy, named in its `seam` field"), so several lenses can legitimately exercise the same priced seam. It is recorded as an observation about how much distinct evidence the "120 lenses" headline represents, not as a correctness defect.
- Exact replay-versus-artifact hash equality is **not verified**; no replay was run.

## Classification

| Check | Class |
|---|---|
| Careful/control hashes differ within a row | guarded (artifact-parsed) |
| Replayed hashes equal published hashes | not probed |
| 120 distinct terminal states | observation: 62 unique pairs, proxy-explained |

**Runtime probe:** not run.
