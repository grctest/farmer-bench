# Findings and fixes — prompt-analysis isolation

Severity-ranked. Every fix is prose only; no repository file was changed. Evidence markers: **[S]** source-verified, **[R]** runtime-probed.

## F1 — Medium **[S][R]** File-length gate hard-codes audit output folder names and misses the real output root

**Location**: `scripts/check-file-length.ts# AUDIT_OUTPUT_PREFIXES` (lines 22-31) and its use at line 50.

The gate enumerates `agent-readiness/`, `agent-readiness-v2/`, `agent-readiness-v3/`, `agent-sales-readiness/`, `agent-environmental-readiness/`, `agent-extra-readiness/`, `testing-readiness/` as strings, but the actual audit outputs live under `prompt_results/`. Runtime probe: `bun run check` failed at `file-size` because `prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/evidence/probe-seed1.json` (1,558 lines) and `.raw.txt` (1,560 lines) were treated as new oversized source files.

**Fix**: delete the literal-prefix list; exclude the operator-configured output root, e.g. `const AUDIT_OUTPUT_ROOTS = ['prompt_results/']` (optionally read from config/env), and keep the `lat.md/` prose exemption. Then re-run `bun run check`. This removes the coupling and stops audit artifacts from blocking the gate. Do not raise `MAX_LINES` or update `file-size-baseline.json` as a workaround.

## F2 — Low **[S]** Production source comment names a prompt folder as id authority

**Location**: `src/farmbench/runner/lifecycle-drivers-environmental.ts:1462`, inside the `FLOWER_SALES_LENSES` doc block.

`Sync: ids must match the numeric prefixes in sales-prompts/59-65` makes a runtime counterfactual-lens constant describe its provenance via an audit folder. The ids themselves (`59-florist-direct-bunch-farmer`, …) are value-bearing and must not change.

**Fix**: reword only the comment to `Sync: lens ids are the published counterfactual ids; keep them stable across releases.` No code, value, or hash change; re-run `bun run check` and golden/determinism tests afterwards.

## F3 — Low **[S]** `lat.md/` embeds concrete prompt/result folder paths

**Locations**: `lat.md/agent-readiness.md:41,57,59,63,65,69,71,121`; `lat.md/testing-readiness.md:5,9`; `lat.md/flowers.md:55`.

The concepts (agent readiness as a design goal, provider-free audits as a test class, counterfactual lens ids) are legitimate; the literal folder paths are not. `agent-readiness.md:121` additionally points at an audit output file `agent-readiness/crops-only-farmer/findings-and-fixes.md` as the home of a finding list — a durable doc should own the claim.

**Fix**: replace folder-path references with capability wording and move the durable claim from the audit output into the lat section, keeping any live `[[src/...#symbol]]` links. Run `node_modules/.bin/lat check` after to confirm no stale wiki link remains.

## F4 — Info **[S]** `scenario` keyword is not audit coupling

**Locations**: `src/farmbench/core/rng.ts#RNG_STREAMS`, `src/farmbench/engine/scenario.ts`, `src/farmbench/engine/state/opening-scenarios.ts`, `src/farmbench/catalog/schemas.ts`, `src/farmbench/api-manifest.json:866-867`.

These are domain vocabulary (opening scenarios, difficulty tiers, scenario-library run modes). Removing them would damage the product description. No fix.

## F5 — Info **[R]** Validation blocker outside this audit's scope

`bun run check` exits 1 at `file-size` (F1 plus two unrelated `observe-*.ts` one-line growths from parallel work); `bun run cycles` exits 1 on a 71-module engine import cycle; `bun test` exceeded the 600 s harness timeout during `cli.test.ts`. None were caused by this analysis, and none were "fixed" by modifying the tree. Re-run the full chain after F1 lands and the parallel work settles.

## Verification posture

- Zero audit-folder references in production paths **cannot be asserted yet**: six groups remain, listed in `step-6-validation.md`. Implementation of F1-F3 is a separate operator request.
- No source, test, config, `lat.md/`, README, golden, or audit folder outside this output folder was edited.
