# Step 5 — Link continuity

All wiki links currently resolve: `./node_modules/.bin/lat check` passed. The proposed prose edits must keep that true.

## Links added by the proposed rewrites

| Proposed link | Target existence check |
|---|---|
| `[[src/farmbench/cli/commands/run.ts#persistScoredRun]]` | Function exists at `cli/commands/run.ts:76` (module-private but linkable by symbol). |
| `[[src/farmbench/validity/gates.ts#evaluateValidityGates]]` | Exists at `validity/gates.ts:188`; already used in `design-decisions.md`. |
| `[[src/farmbench/engine/events.ts#scoreEventResponse]]` | Already present at `lat.md/testing-readiness.md:23`; keep unchanged. |

## Links removed

D-04 deletes references to generated audit folders (`testing-readiness/README.md`, `testing_prompts/README.md`, `prompts/testing_prompts/README.md`, `prompt_results/testing-readiness/<test>/`). These are repository paths, not `lat.md/` section IDs; removing them cannot break `lat check`. If `lat.md/lat.md:64` keeps the `testing-readiness` topic, its index link stays valid because the section itself remains.

## Navigation impact

No subsystem is renamed or moved by the proposed edits, so `lat.md/navigation.md` needs no update for this pass. `run.ts#persistScoredRun` is a new first-hop symbol for "how does a scripted run become an archive?" — proposed addition to `navigation.md#Tools and agent behavior` or a short note in `navigation.md#Persistence and providers` (text only, not applied). Do not add a new navigation family.

## Guardrail

No `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`, generated instruction file or audit output folder was edited. The D-04 proposal is text for a later pass, not an applied deletion.
