# Rankability and minimum sample - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/07-rankability-min-sample-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine defines rankability and the five-run minimum and the server exposes a `smallSample` flag on leaderboard entries, but no dashboard screen consumes the leaderboard, no score shows its sample size, and nothing can block a strong claim.

## What the prompt asks for

- The rankable outcomes and the minimum ranked sample are visible, not folklore.
- Every outcome is classified rankable or excluded, with a plain reason, from seed-1 runs.
- A non-rankable outcome is removed from the leaderboard, not merely flagged.
- A harness-failed attempt is legitimately replaced or stays excluded - never quietly ranked.
- The leaderboard consumes only rankable outcomes.
- Fewer than five ranked runs cannot be published as a strong result.
- No surface lets a small sample be dressed as a strong one.
- An annotation that is only advisory is labelled as such.
- Guided Farm: Leaderboard card, Ranking section in the run report, Rankability row on the Integrity desk.
- Manual: brief forms to inspect an outcome and its exclusion reason.
- AI cockpit: a job detail with the ranked count, exclusions and any replaced harness failure.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rules visible (rankable outcomes, minimum sample) | no | no | no | `RANKABLE_OUTCOMES` and `MIN_RANKED_ATTEMPTS = 5` exist (`src/farmbench/runner/rankability.ts:9-12`); no component renders them |
| Outcome classification with a reason | partial | no | partial | The run report's validity row says "run is ranked" or "run is excluded from ranking" with no reason (`src/_elysia/app/src/validity-summary.ts:68-91`); `SeasonAttemptView` carries `excludedFromRanking` and `failureClass` (`src/_elysia/app/src/protocol.ts:285-296`) but no screen lists attempts |
| Excluded outcome removed from the board | no | no | partial | `buildHumanLeaderboard` filters with `isRankable` (`src/_elysia/app/src/sessions/leaderboard.ts:93`) and `buildLeaderboard` throws on excluded records (`src/farmbench/runner/results.ts:1101-1110`); no UI shows the board or the exclusion list |
| Harness failure replaced or excluded | no | no | no | `requiresSameSeedReplacement` exists (`rankability.ts:93-97`); no surface shows a swap |
| Leaderboard screen | no | no | no | `SEASON_TABS` includes 'leaderboard' (`src/_astro/src/lib/route-query.ts:10`) but no page uses it and `getSeasonLeaderboard` (`src/_astro/src/api/client.ts:209-212`) has no caller |
| Block a small sample from a strong claim | no | no | no | `smallSample` is only a boolean on the view (`protocol.ts:321`, `src/_elysia/app/src/redact.ts:235`); no claim surface exists |
| Every score shown with its sample size | no | no | no | `RunListItem` has no ranked count (`protocol.ts:129-144`); leaderboard entries have `runCount` but no UI displays them |
| "3 of 5 ranked runs" meter | no | no | no | The count and the minimum never reach the same view |
| Advisory annotation labelled | no | no | no | No annotation surface exists |
| Empty state | no | no | no | No rankability component can render one |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- The leaderboard API is fully built - season routes return `LeaderboardView` with `runCount` and `smallSample` (`src/_elysia/app/src/routes/seasons.ts:182-191`, `protocol.ts:312-336`) - but no Astro page consumes it; the only 'leaderboard' reference in the frontend is an unused tab constant (`route-query.ts:10`).
- `smallSample` is a bare boolean (`protocol.ts:321`, `redact.ts:235`); the view carries no minimum and no shortfall, so "3 of 5" cannot be rendered without a protocol change.
- The Runs page and run detail never show whether a run is ranked or excluded: `RunListItem` (`protocol.ts:129-144`) has no rankability field, even though the validity summary derives one.
- The validity summary maps an excluded run to the state `self-attested` (`validity-summary.ts:68-76`) - exclusion is not self-attestation, and that label teaches the wrong thing.
- No exclusion list is exposed next to the board, so the prompt's "excluded but still on the board" check has no surface.
- There is no harness-failure replacement view: `requiresSameSeedReplacement` (`rankability.ts:93-97`) is referenced only by the season machinery, and `buildLeaderboard`'s duplicate-run guard (`results.ts:1121-1125`) is invisible.
- The publication refusal exists only as a throw: `buildLeaderboard` with `publication: true` throws below five ranked attempts (`results.ts:1136-1144`) and the CLI prints a warning (`src/farmbench/cli/commands/leaderboard.ts:38-43`); the dashboard neither blocks nor warns.
- The V10 gate evidence string already contains the count, minimum and `smallRankedSample` (`src/farmbench/validity/gates.ts:571-581`), but it is only visible in a CLI decision file.
- Practice runs are labelled in the Play screen (`src/_astro/src/islands/PlayScreen.tsx:403`, `PlayScreen.tsx:467`), which is the only rank hint a player sees in Guided Farm.
- No probe, reset or finding affordance exists, so injecting a harness failure or a small sample cannot be played.

## Proposed UX

- **Leaderboard card, Integrity desk:** a compact card - "Ranked outcomes · 3 of 5 minimum · small sample" - with a state chip (sufficient, small sample, no ranked runs) and a "Build preview" button. This is the only place a player learns that a board has a minimum.
- **Board preview:** only rankable rows, each with its model, median NAV, `runCount` and a small-sample chip; the exclusion list sits beside it, never behind a filter, and every excluded outcome names its reason in plain words.
- **Sample meter:** "3 of 5 ranked runs - 2 more needed" with a plain sentence "Small sample - not a strong result", never a progress bar that reads as achievement.
- **Outcome row:** opens a drawer with run id, outcome, rankable yes/no, the reason, whether it is on the board, and - for a harness failure - the replacement run and whether the replacement entered ranking.
- **Strong-claim dialog:** the claim text, the ranked sample behind it, and a disabled "Publish as strong result" with the shortfall named. When the sample is sufficient the button enables and the accepted claim shows the ranked count it rests on.
- **Probe card:** inject a harness-failed attempt or a 1-4 run sample in a labelled test, with the expectation stated ("the failed attempt must not rank", "the strong claim must be blocked") and a "Reset" banner.
- **Empty state:** "No ranked outcomes yet. Finish a seed-1 season to classify one."
- Primary flow: (1) notice ranked versus excluded counts; (2) open an outcome and read its reason; (3) inject a harness failure in a labelled test; (4) build the preview and confirm it is absent; (5) attempt a strong claim on three runs and read the block; (6) reset the probe; (7) publish only when five ranked runs exist, or file a finding.

## Data and server needs

- Extend `LeaderboardEntryView` (`src/_elysia/app/src/protocol.ts:312-328`) with `minimumRankedSamples` and `shortfall`, or add a `RankabilityView { minimum, rankedCount, smallSample, state, excluded: { runId, outcome, reason, onBoard }[], replaced: { original, replacement, enteredRanking }[] }`.
- Add `GET /api/seasons/:seasonId/rankability` (or fold into the existing leaderboard response at `routes/seasons.ts:182`) projecting the engine classification, never re-deriving it in Elysia; the UI classifies nothing itself.
- Add `GET /api/runs/:runRef/rankability` for the single-run report row so the Runs page can show ranked or excluded with the reason.
- The strong-claim block must be decided server-side from `isSmallRankedSample` (`rankability.ts:100-102`) and `buildLeaderboard`'s publication refusal (`results.ts:1136-1144`); the UI shows the block and the shortfall, never a client-side comparison.
- Probe state is server-owned (create and reset) and cannot write to a real board or result.
- A finding is an `InboxEntryView` (`protocol.ts:1179-1189`) with the outcome or probe in primitive details.
- Do not expose seeds; counts, run ids and reasons are enough.

## Accessibility

- Keyboard path through the outcome table, sample meter and claim dialog; focus returns to the originating row.
- Rankable, excluded, replaced and small-sample states use icon + text, never colour alone.
- Counts and scores use tabular figures with units; the sample size is always adjacent to the score.
- Reduced motion: no count-up on the sample meter - the settled count appears directly.
- "Rankable", "excluded", "harness failure" and "small sample" get a first-use tooltip.

## Player mental model and learnability

- **Prerequisites:** a leaderboard ranks comparable outcomes; not every run is comparable; a small sample is uncertain.
- **Likely misconception:** "A high average from three runs is a strong result." Five ranked runs is the minimum, and a small sample is not strong.
- **First success:** see one outcome classified with its reason and absent from the board preview.
- **Teaching order:** outcome -> rankable -> exclusion -> failed attempt -> board -> small sample.
- **Safe practice:** both probes are labelled, reversible and cannot publish a result.

## Usability risks

- **An excluded outcome still ranks** - prevention: the board preview shows only included rows and the exclusion list sits beside it; recovery: file a finding.
- **A small sample is read as a badge of quality** - prevention: plain "not a strong result" wording and a disabled strong claim; recovery: run more seasons.
- **A harness failure is swapped in silently** - prevention: the swap is shown with its outcome and reason in the job and the run; recovery: file a finding.
- **A score is shown without its sample size** - prevention: the ranked count is always adjacent to the score; recovery: open the sample meter.

## Emotional experience and pacing

- **Before:** skepticism - a leaderboard position is a claim about comparability.
- **During:** diligence with a protective satisfaction as unrankable outcomes drop out.
- **After:** confidence when the board is clean and the sample is sufficient; concern when a small sample almost passed.
- **Peak and ending:** the peak is the strong claim blocked with a precise shortfall; the ending is an honest board or a filed finding.

## Juice and feedback moments

- **An outcome is classified** (level 1): the row settles with its reason and inclusion state; reduced motion: instant settle; sound: none.
- **A small-sample strong claim is blocked** (level 2): a calm amber card with "3 of 5" and the shortfall; reduced motion: static card; sound: one low note, opt-in.
- **A leaderboard result is accepted** (level 3): a static stamp with the ranked count behind it; reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see exclusion reasons, or only the fact that a run was excluded?
- Is five the right minimum ranked sample for every board, or should it vary by season length?
- Should a small-sample result appear on the board at all with a label, or be hidden until it qualifies?
- Which outcomes should be non-rankable - harness failure only, or also abandoned or invalid seasons?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The board shows only rankable outcomes, and every excluded outcome is listed with a reason.
- [ ] Fewer than five ranked runs cannot be published as a strong result.
- [ ] A small sample blocks a strong claim rather than only being annotated.
- [ ] A harness-failed attempt never enters ranking through replacement.
- [ ] Every score is shown with its ranked sample size.
- [ ] An advisory annotation is labelled and never presented as a block.

## Core dependencies (out of scope)

- The rankable allowlist, the minimum ranked sample and the leaderboard builder are scoring and engine authority.
- Replacing a harness-failed attempt is season-manager authority; the UI displays the swap.
- The UI classifies nothing itself; it displays the engine's classification, reasons and counts.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The leaderboard API is fully built - season routes return `LeaderboardView` with `runCount` and `smallSample` (`src/_elysia/app/src/routes/seasons.ts:182-191`, `protocol.ts:312-336`) - but no Astro page consumes it; the only 'leaderboard' reference in the frontend is an unused tab constant (`route-query.ts:10`).
  - `smallSample` is a bare boolean (`protocol.ts:321`, `redact.ts:235`); the view carries no minimum and no shortfall, so "3 of 5" cannot be rendered without a protocol change.
  - The Runs page and run detail never show whether a run is ranked or excluded: `RunListItem` (`protocol.ts:129-144`) has no rankability field, even though the validity summary derives one.
  - The validity summary maps an excluded run to the state `self-attested` (`validity-summary.ts:68-76`) - exclusion is not self-attestation, and that label teaches the wrong thing.
  - No exclusion list is exposed next to the board, so the prompt's "excluded but still on the board" check has no surface.
  - There is no harness-failure replacement view: `requiresSameSeedReplacement` (`rankability.ts:93-97`) is referenced only by the season machinery, and `buildLeaderboard`'s duplicate-run guard (`results.ts:1121-1125`) is invisible.
  - The publication refusal exists only as a throw: `buildLeaderboard` with `publication: true` throws below five ranked attempts (`results.ts:1136-1144`) and the CLI prints a warning (`src/farmbench/cli/commands/leaderboard.ts:38-43`); the dashboard neither blocks nor warns.
  - The V10 gate evidence string already contains the count, minimum and `smallRankedSample` (`src/farmbench/validity/gates.ts:571-581`), but it is only visible in a CLI decision file.
  - Practice runs are labelled in the Play screen (`src/_astro/src/islands/PlayScreen.tsx:403`, `PlayScreen.tsx:467`), which is the only rank hint a player sees in Guided Farm.
  - No probe, reset or finding affordance exists, so injecting a harness failure or a small sample cannot be played.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
