# Rankability and minimum sample - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/validity/07-rankability-min-sample-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine enforces a five-run minimum and excludes failed or unrankable attempts (`src/farmbench/runner/rankability.ts:9`, `:71-103`; `src/farmbench/runner/results.ts:1138-1145`), and the API already projects `smallSample` per leaderboard entry (`src/_elysia/app/src/protocol.ts:666-691`), but no dashboard screen renders a leaderboard, a sample meter or an exclusion list: the leaderboard client method has no caller (`src/_astro/src/api/client.ts:224-231`).

## What the prompt asks for

- The rankable outcomes and the minimum ranked sample are visible, not folklore.
- Every outcome is classified rankable or excluded with a plain reason, from seed-1 runs.
- A non-rankable outcome is removed from the leaderboard, not merely flagged.
- A harness-failed attempt is legitimately replaced or stays excluded - never quietly ranked.
- The leaderboard consumes only rankable outcomes.
- Fewer than five ranked runs cannot be published as a strong result.
- No surface lets a small sample be dressed as a strong one.
- An annotation that is only advisory is labelled as such.
- Guided Farm: a Leaderboard card, a Ranking section in the run report, a Rankability row on the Integrity desk.
- Manual: brief forms to inspect an outcome and its exclusion reason; AI cockpit: a job detail with the ranked count, exclusions and any replaced harness failure.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See the rules (rankable outcomes, minimum sample) | no | no | no | The constants exist (`rankability.ts:9-12`) but no component renders them; the glossary has no entry (`src/_astro/src/game/glossary.ts`) |
| Classify every outcome with a reason | no | no | no | `shouldExcludeFromRanking` returns a boolean (`rankability.ts:71-86`); `SeasonAttemptView` carries `failureClass` and `excludedFromRanking` (`protocol.ts:639-650`) but no UI lists a season's attempts |
| Excluded outcome removed from the board | partial | no | no | The leaderboard builder groups only validated ranked runs (`src/farmbench/runner/results.ts:1130-1195`); no board UI exists to show it |
| Harness failure replaced or excluded | partial | no | no | `requiresSameSeedReplacement` is engine policy (`rankability.ts:93-98`); no job or run surface shows a swap |
| Build only rankable outcomes | partial | no | no | `buildSeasonLeaderboard` and `leaderboardView` serve it (`src/_elysia/app/src/routes/seasons.ts:136`, `src/_elysia/app/src/redact.ts:232-262`); the client method is unused (`client.ts:224-226`) |
| Block small samples | yes | no | no | Publication throws below the minimum (`results.ts:1138-1145`) and entries carry `smallSample` (`results.ts:1194-1196`; `sessions/leaderboard.ts:123`) - enforced server-side, invisible client-side |
| Stop the strong claim | partial | no | no | The CLI leaderboard refuses below the minimum (`src/farmbench/cli/commands/leaderboard.ts:36-39`); the dashboard has no claim flow at all |
| Advisory annotation labelled | no | no | no | `smallSample` is a plain boolean on `LeaderboardEntryView` (`protocol.ts:675`) with no advisory/enforced wording |
| Ranking section in the run report | partial | no | no | The run report has a single "Ranking eligibility" row from the run record (`src/_elysia/app/src/validity-summary.ts:179-211`), not a sample or exclusion list |
| Rankability row on the Integrity desk | no | no | no | The Integrity desk has no rankability card (`src/_astro/src/components/game/integrity-desk.tsx:1346-1352`) |
| Empty state | no | no | no | No leaderboard or ranking component exists |

Legend: yes = the surface supports it today; partial = an adjacent element exists but does not do the job; no = nothing in the dashboard does it. Guided Farm = the game screen and Farm Office desks; Manual = the action and wizard forms; AI cockpit = Runs, Run detail and Jobs.

## Gaps

- The leaderboard is served (`src/_elysia/app/src/routes/seasons.ts:182`) and typed (`protocol.ts:666-691`), but no Astro screen calls it; `SEASON_TABS` includes `leaderboard` (`src/_astro/src/lib/route-query.ts:10`) with no page behind it.
- `LeaderboardEntryView.smallSample` (`protocol.ts:675`) and `SeasonListItem.rankable`/`failures` (`protocol.ts:652-658`) are projected but unrendered.
- The run report's ranking row is a single attempt's eligibility, not the board's ranked count (`validity-summary.ts:179-211`).
- V10 in the release panel is a conditional gate row with no stored evidence (`release-panel.tsx:36`, `:45-58`), and its not-published entry says only that the ranked attempt count is season-level (`release-evidence.ts:83-89`).
- There is no exclusion list, so an excluded outcome and a clean run look identical in the dashboard.
- There is no sample meter: "3 of 5 ranked runs" appears nowhere, even though the refusal message and `minimumRankedSamples` exist server-side (`results.ts:1141`, `:1195`).
- No surface shows a harness-failure replacement; the policy is engine-only (`rankability.ts:93-98`).
- `SeasonAttemptView.failureClass` and `excludedFromRanking` (`protocol.ts:644-647`) have no list view to appear in.
- The only player-visible rank cue is the "Practice, unranked" badge (`src/_astro/src/islands/PlayScreen.tsx:468`; `src/_astro/src/components/game/farm-summary.tsx:302`), which says nothing about the board's sample size.
- The glossary has no entry for "rankable", "excluded", "harness failure" or "small sample" (`src/_astro/src/game/glossary.ts`).

## Proposed UX

- **Leaderboard card on the Integrity desk or the season summary:** "Ranked runs · 3 of 5" with a sample-meter bar, the state (sufficient / small sample / no ranked runs) and an "Open board" button. It earns its place because a score without its sample is a claim, not a result.
- **Outcome table:** run, outcome, rankable yes/no, the plain reason, and whether it appears on the board. Filter chips by rankable state with the total kept visible; excluded rows stay listed next to the board preview, never hidden.
- **Sample meter:** "3 of 5 ranked runs - 2 more needed", with "small sample - not a strong result" in plain words and no celebratory styling.
- **Board preview:** only included rows, each score with its ranked sample size adjacent at every width; the exclusion list sits beside it.
- **Failed-attempt panel:** the injected failure, its replacement (if any), and whether the replacement entered ranking - with the same-seed rule stated for `harness_error`.
- **Strong-claim dialog:** the claim text, the ranked sample behind it, and the block "3 of 5 ranked runs - this is not a strong result" with the deficit named. The button is disabled with the shortfall written under it.
- **Two labelled probes:** "Inject harness failure" and "Probe small sample (1-4 runs)" - each marked as a test, each reversible from a probe banner.
- **Empty state:** "No ranked outcomes yet. Finish a seed-1 season to classify one."
- Primary flow: (1) the card shows ranked runs, exclusions and whether the sample is large enough; (2) the player opens an outcome and reads its classification; (3) injects a harness failure and sees it absent from the board preview; (4) probes a small sample and attempts a strong claim; (5) reads the block with the shortfall; (6) resets the probe and publishes only when the sample is sufficient - or files a finding.

## Data and server needs

- Render the existing `LeaderboardView` (`protocol.ts:684-691`) on a season screen; it already carries `runCount`, `smallSample` and per-run rows (`protocol.ts:666-682`).
- Add an exclusion projection to `LeaderboardView` or `SeasonDetail`: per attempt `{ runId, outcome, rankable, reason, onBoard }`, plus the replacement `{ failedRunId, replacementRunId, reason }`.
- Expose `MIN_RANKED_ATTEMPTS` and `RANKABLE_OUTCOMES` in the season summary so the rules can be printed from one authority (`rankability.ts:9-12`).
- Add a probe endpoint that injects a harness failure or a 1-4 run sample on a copy and a reset that restores the ranked set; a reload must not leave a phantom probe.
- Keep the strong-claim block server-side: the dashboard reads the same `isSmallRankedSample` verdict (`rankability.ts:100-103`), never a local comparison.
- Carry a ranking finding through the existing ledger (`integrity-plan.ts:686-780`) or an `InboxEntryView` (`protocol.ts:3256`).
- If the harness replacement runs as a job, show the original failure, the replacement and whether it entered ranking in the job detail (`src/_elysia/app/src/routes/jobs.ts`).

## Accessibility

- Keyboard path: season tab -> outcome row -> sample meter -> claim dialog; Escape returns focus to the row.
- Rankable, excluded, replaced and small-sample use icon plus text, never colour alone.
- Counts and scores use tabular figures with units; the sample size is always adjacent to the score.
- The block message is a live region (`aria-live="polite"`), announced when the claim is refused.
- Reduced motion: no count-up on the sample meter; the settled count appears directly.
- 360 px: the leaderboard card and sample meter stack, and the score never separates from its sample size at any width.

## Player mental model and learnability

- **Prerequisites:** a leaderboard ranks comparable outcomes; not every run is comparable; a small sample is uncertain.
- **Likely misconception:** "A high average from three runs is a strong result." Five ranked runs is the minimum, and a small sample is not strong.
- **First success:** see one outcome classified with its reason and absent from the board preview.
- **Teaching order:** outcome -> rankable -> exclusion -> failed attempt -> board -> small sample.
- **Safe practice:** both probes are labelled, reversible, and cannot publish a result.

## Usability risks

- **An excluded outcome still ranks** - prevention: the preview shows only included rows and the exclusion list sits beside it; recovery: file a finding.
- **A small sample is read as a badge of quality** - prevention: plain "not a strong result" wording and a disabled strong claim; recovery: run more seasons.
- **A harness failure is swapped in silently** - prevention: the swap is shown with its outcome and reason; recovery: file a finding.
- **A score is shown without its sample size** - prevention: the ranked count is always adjacent to the score; recovery: open the sample meter.
- **An advisory annotation is read as a block** - prevention: the annotation says "advisory" and the block is a separate, enforced state; recovery: file a finding.

## Emotional experience and pacing

- **Before:** skepticism - a leaderboard position is a claim about comparability.
- **During:** diligence with a protective satisfaction as unrankable outcomes drop out.
- **After:** confidence when the board is clean and the sample is sufficient; concern when a small sample almost passed.
- **Peak and ending:** the peak is the strong claim being blocked with a precise shortfall; the ending is an honest board or a filed finding.

## Juice and feedback moments

- **An outcome is classified** (level 1): the row settles with its reason and inclusion state; reduced motion: instant settle; sound: none.
- **A small-sample strong claim is blocked** (level 2): a calm amber card with "3 of 5" and the shortfall; reduced motion: static card; sound: one low note, opt-in.
- **A leaderboard result is accepted** (level 1 in the board view, level 3 only as a Guided Farm milestone): a static stamp with the ranked count behind it - evidence surfaces stay at ledger level (`theories/juice-theory.md:284`); reduced motion: same; sound: quiet completion, opt-in.

## Open questions

- Should students see exclusion reasons, or only the fact that a run was excluded?
- Is five the right minimum for every board, or should it vary by season length?
- Should a small-sample result appear on the board with a label, or be hidden until it qualifies?
- Which outcomes should be non-rankable - harness failure only, or also abandoned or invalid seasons?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The board shows only rankable outcomes, and every excluded outcome is listed with a reason.
- [ ] Every score is shown with its ranked sample size, at every width.
- [ ] Fewer than five ranked runs cannot be published as a strong result, and the block names the shortfall.
- [ ] A small sample blocks a strong claim rather than only being annotated.
- [ ] A harness-failed attempt's replacement is shown with its reason and never enters ranking silently.
- [ ] An advisory annotation is labelled and never presented as a block.
- [ ] At 360 px no horizontal overflow, and axe is clean with the claim dialog blocked.

## Core dependencies (out of scope)

- The rankable allowlist, the minimum ranked sample and the leaderboard builder are scoring/engine authority (`src/farmbench/runner/rankability.ts`, `src/farmbench/runner/results.ts`).
- Replacing a harness-failed attempt is season-manager authority; the UI displays the swap.
- The UI classifies nothing itself; it displays the engine's classification, reasons and counts.
