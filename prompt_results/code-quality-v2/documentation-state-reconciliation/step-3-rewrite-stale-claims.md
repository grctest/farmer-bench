# Step 3 — Rewrite stale claims

Proposed prose edits only. No file was changed; exact text belongs in [findings-and-fixes.md](findings-and-fixes.md).

## D-01 — V10 described as unconditional

**Current (`lat.md/design-decisions.md:57`):** "evaluateValidityGates returns a result per gate V1 through V10, and `validityReleaseReport` publishes only when all of them pass."

**Source reality (`validity/gates.ts:232-235`):** V10 is appended only when `evidence.v10` is supplied.

**Proposed rewrite:** "evaluateValidityGates always returns V1–V9 and appends V10 when ranked-sample evidence is supplied; `validityReleaseReport` publishes only when every returned gate passes. Omitting a V1–V9 evidence section fails closed, while omitting `evidence.v10` removes the ranked-sample check rather than failing it." This keeps the limitation visible instead of overstating readiness.

## D-02 — scripted scored-run persistence undocumented

**Current (`lat.md/cli-and-operations.md:11-15`, `cli-commands.md:9-17`):** describe run routing and the no-op/scripted drivers without mentioning that a scored run is persisted.

**Source reality (`cli/commands/run.ts:76-140,305-322`):** `persistScoredRun` writes an opening snapshot, a terminal phase commit, a score, a run manifest and an archive manifest for `scripted_farm_year`; failures are logged as warnings and do not change the command's exit status.

**Proposed rewrite:** add one sentence to `cli-and-operations.md#Command surface`: "`run --driver scripted_farm_year` also persists the scored run (snapshot, terminal commit, manifest and archive root) via `persistScoredRun`; a storage failure is logged as a warning and does not change the command's exit code." Add a matching `src/farmbench/cli/commands/run.ts#persistScoredRun` wiki link. Do **not** claim the no-op driver persists anything.

## D-03 — README readiness framing

`README.md:3-7,48` is already appropriately conservative ("partial benchmark", "not an AI evaluation", "provider adapters are not yet integrated"). No rewrite proposed. This is recorded explicitly so a future pass does not "simplify" those caveats away.

## D-04 — audit artifacts presented as graph content

**Current (`lat.md/testing-readiness.md:3-11`):** references `testing-readiness/README.md`, `testing_prompts/README.md`, `prompts/testing_prompts/README.md` and `prompt_results/testing-readiness/<test>/`.

**Proposed action:** move this section's audit-inventory prose out of `lat.md/` (the AGENTS.md rule puts proposals and generated-audit inventories outside the graph) and keep only a one-paragraph snapshot of the implemented guards that the audits confirmed. Preserve the source-verified guard statements in :17 and :23 (they describe real code such as `engine/events.ts#scoreEventResponse` being advisory) and drop the folder paths and counts. Update `lat.md/lat.md:64` index entry if the section is renamed.

## D-05 — validation claims that cannot be verified here

`README.md:48` and `CONTRIBUTING.md:13` describe `bun run check` accurately as a chain. No rewrite: the blockage is environmental (`bun` missing), not a stale doc. Recorded in [step-6-validation.md](step-6-validation.md) as unverified rather than disproven.
