# Step 5 — Build artifacts

**Source-verified**: `src/farmbench/api-manifest.json` was grepped for `prompts/`, `readiness`, `scenario`, `environmental-prompts`, `sales-prompts`, `testing_prompts`. The only matches are export names `scenarioFamily` and `scenarioSeedSet` (lines 866-867), which come from the scenario-library domain surface (`src/farmbench/public/ops-runner.ts`), not from audit folders. No generated manifest path embeds an audit folder.

`docs/` was grepped for the same patterns: no matches.

## Gate-coverage finding (runtime-probed)

`bun run check` failed at the `file-size` step with:

```
prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/evidence/probe-seed1.json has 1558 lines; maximum is 1500 (new oversized file)
prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/evidence/probe-seed1.raw.txt has 1560 lines; maximum is 1500 (new oversized file)
src/farmbench/engine/observe-alerts.ts grew to 2375 lines; baseline is 2374
src/farmbench/engine/observe-views.ts grew to 3466+1 lines; baseline is 3466
```

The first two lines are a direct consequence of `AUDIT_OUTPUT_PREFIXES` omitting the `prompt_results/` root: the gate walks all tracked files via `git ls-files`, and those audit artifacts are not excluded. This is evidence for the step-3 fix. The two `observe-*.ts` one-line increases are outside this audit's scope (parallel work in the shared tree).

## Conclusion

Generated artifacts are clean of audit paths. The artifact *gate* is not: it is coupled to audit folder names and currently misclassifies audit output as source.
