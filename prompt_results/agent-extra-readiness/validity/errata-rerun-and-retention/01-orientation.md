# Stage 1 - Orientation

## What this stage asks

Read the publication, reports and baseline docs, and decide whether the agent actually sees the no-overwrite and rerun policies before it starts making decisions.

Docs in scope: `lat.md/validity.md#Publication gates`, `lat.md/season-workflows.md#Reports`, `lat.md/validity-evidence.md#Baselines` and `#Errata and retention`, plus `README.md`.

## What the docs promise

- `lat.md/validity-evidence.md#Errata and retention` (lines 51-55): "Errata records corrections; retention policy keeps replacement-only evidence bounded." It states `overwriteHistoricalEvidence` is false and `requiresRerunForRuleChange` is true, "enforced by `requiresRerunForRuleChange`". It also says `assertReplacementOnlyForHarnessError` allows replacement "on the same seed ... and only when the original evidence is still retained", and that `recoverPlantedReportingBug` checks "that both the original and corrected evidence survive".
- `lat.md/season-workflows.md#Reports` (lines 51-57): leaderboards "rank only rankable manifests and carry validity evidence".
- `lat.md/season-workflows.md#Cost and closure reporting` (lines 65-73): at close, `assertSeasonCloseable` validates the attempt set, and "a `harness_error` additionally needs a started-or-finished same-seed replacement".
- `lat.md/validity.md#Publication gates` (lines 7-11): V1-V9 and V13 are the mandatory gates; V10-V12 are conditional. Nothing in the gate list names errata, reruns or retention.
- `README.md` (lines 11-23): deterministic replay, shared committed seed set, "only attempts with clean outcomes and passing evidence can rank", five ranked attempts minimum.

So the documentation itself frames errata/retention as a publication concern, not a farm-play concern.

## What the code actually exposes to the agent

The agent's only interface is the tool registry plus the prompt. I traced every surface that could carry the policy:

1. **No tool names or describes errata, rerun, retention or replacement.** `src/farmbench/tools/registry.ts#TOOL_REGISTRY` is assembled from the domain entry arrays; a search over all `name:` literals under `src/farmbench/tools` for `season`, `errata` and `replace` yields only `get_season_manifest` and `enroll_ecosystem_market_season`. There is no `get_errata`, no `replace_attempt`, no `verify_retention`.
2. **`get_season_manifest` returns the sealed bundle, not the policy.** `src/farmbench/tools/registry/foundation.ts#invokeE2` (line 1044) reads `manifest.json` through `seasonManifestPath` and returns it. The bundle's `AttemptManifest` shape (`src/farmbench/season/orchestration.ts#AttemptManifest`, lines 70-148) has no `replacementOfRunId`/`replacedByRunId`, no errata field and no retention state, so an agent reading it cannot tell that a harness failure was replaced, must be replaced, or was corrected by an erratum.
3. **The prompt never mentions the policy.** `src/farmbench/providers/prompt.ts#buildDayPrompt` has no errata/rerun/replacement line (grep over `prompt.ts` and `session.ts` for `errata|replacement|rerun` returns nothing).
4. **No dashboard projection either.** `src/_elysia/app/src/protocol.ts` has no replacement/errata fields, and `src/_elysia/app/src/routes/seasons.ts#createSeasonRoutes` projects manifests, leaderboard, report totals and progress only. So even the operator UI does not show the policy.

What the agent *does* see is the ordinary 365-day contract, which is consistent: `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` is `DAYS_PER_CROP_YEAR` (365), `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR` is 365 x 4 phases = 1,460, and the committed fixed-seed artifact `docs/reference/scripted-year-baseline.json` records three completed 365-day seed runs (seed 1: profit -23,045,970 cents, `finalHash` `362bcd64...`). The horizon itself works; the errata/retention policy is simply absent from the agent's world.

## Findings

| Id | Severity | Finding |
| --- | --- | --- |
| M-6 | Medium | No agent-visible errata, rerun or retention surface exists: no tool, observation field, prompt text or dashboard route lets the agent see the no-overwrite/rerun policy or the replacement state of its own season. |
| L-7 | Low | `ERRATA_REGISTER` is never validated at load: `assertErrataRegister` (`src/farmbench/validity/errata.ts#assertErrataRegister`) has zero callers outside tests, so a malformed register ships silently. |

## What works

- The 365-day, four-phase horizon is coherent across `SEASON_HORIZON_DAYS`, `TICKS_PER_CROP_YEAR` and the committed seed-1 reference artifact.
- Manifest reads are strict: `src/farmbench/season/manifests.ts#readSeasonManifest` re-derives each `attemptContentHash` and verifies archive roots by default, so an agent that does read a manifest sees sealed facts.

## How to fix

- Add a read-only `get_errata_status` (or extend `get_season_manifest`) that returns the applicable `ERRATA_REGISTER` rows for the current engine version, `ERRATA_VERSION_POLICY`, and the season's replacement annotations (`seasonErrataAnnotations`). Register it in `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`.
- Include `replacementOfRunId`/`replacedByRunId` in `AttemptManifest` (see M-4) so the manifest itself is self-describing.
- Call `assertErrataRegister(ERRATA_REGISTER)` at module load in `src/farmbench/validity/errata.ts`.
