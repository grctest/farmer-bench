# Step 3 — Remove coupling (proposed, not applied)

All changes below are **proposals only**; no file was edited.

## 3.1 `src/farmbench/runner/lifecycle-drivers-environmental.ts`

**Symbol**: `FLOWER_SALES_LENSES` doc comment at lines 1458-1463.
**Current**: `Sync: ids must match the numeric prefixes in sales-prompts/59-65.`
**Proposed**: `Sync: lens ids are the published counterfactual ids; keep them stable across releases.` Keep the literal ids (`59-florist-direct-bunch-farmer`, …) unchanged so hashes and provenance stay byte-identical. No control flow, values, or system order change.

## 3.2 `scripts/check-file-length.ts`

**Symbol**: module-level `AUDIT_OUTPUT_PREFIXES` (lines 22-31) and its use at line 50.
**Proposed**: replace the seven hard-coded output folder prefixes with a single config-driven exclusion rooted at the actual output location, e.g. read a `AUDIT_OUTPUT_ROOTS` list from an operator-provided env/file defaulting to `['prompt_results/', 'plan-prompts/']`, or simply `if (filePath.startsWith('prompt_results/')) continue;`. This removes concrete audit folder names from the gate and fixes the observed miss where `prompt_results/agent-extra-readiness/.../probe-seed1.json` was treated as source. Preserve the `lat.md/` prose exemption at line 49.

## 3.3 `lat.md/` prose

- `lat.md/agent-readiness.md:41,57,59,63,65,69,71,121`: replace concrete prompt/output folder paths with capability wording ("the production readiness scenario set", "the environmental readiness scenarios", "the sales readiness scenarios"), while retaining the [[agent-readiness]] concept and any live code backlinks.
- `lat.md/testing-readiness.md:5,9`: replace `testing_prompts/README.md` and `prompt_results/testing-readiness/<test>/` with "the provider-free scenario suite" and "its per-scenario result folders".
- `lat.md/flowers.md:55`: replace `sales-prompts/59-65` with "the published flower buyer proxy lens ids".

These are documentation-only rewordings; `lat check` must still pass after they are applied, so any `[[...]]` link that names a removed path must be converted to a concept link or dropped deliberately.
