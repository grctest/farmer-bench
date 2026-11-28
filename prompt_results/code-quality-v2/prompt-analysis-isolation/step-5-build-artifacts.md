# Step 5 — Build artifacts

Evidence: **[SRC]** + **[RT]** + **[ART]**.

- `src/farmbench/api-manifest.json` — scanned for `prompts/`, `agent-*`, `testing-readiness`, `sales-prompts` strings: **0 matches**. [RT] No audit path is embedded in the generated manifest.
- `scripts/generate-api-manifest.ts` — builds from `index.ts` only; no audit path is introduced. [SRC]
- `docs/**`, `README.md`, `CONTRIBUTING.md` — zero audit-folder references. [RT]
- `scripts/check-file-length.ts:24` excludes `prompt_results/`; current `file-size` violations are four *source* files (`finance.ts` 2391>2378, `machinery.ts` 3164>3119, `observability.ts` 2618>2589, `validity/calibration.ts` 1599>1590) and zero audit artifacts. [RT] + [ART] (`scripts/file-size-baseline.json`)

Conclusion: the original build-artifact leak (F1) no longer reproduces. No generated file needs a regeneration as part of this audit.
