# Stage 6 - Small-sample probe

Publish with fewer than five ranked runs: is the result blocked or only
annotated `smallSample`?

## Documented contract

- `lat.md/scoring.md#Rankability and validity gates`: `MIN_RANKED_ATTEMPTS` is
  5 and "`isSmallRankedSample` discloses small samples rather than silently
  dropping them".
- `lat.md/validity.md#Publication gates`: "V10 blocks one-run leaderboards",
  `readRankedAttemptCount` takes the smallest `runCount` on the board.
- `lat.md/cli-commands.md#Leaderboard and reports`: the CLI warning is
  advisory, "a small board still prints, but it is flagged as unpublishable
  under V10".

## Where the hard gate lives

1. `src/farmbench/runner/results.ts#buildLeaderboard` (1216-1223): throws
   `RangeError` only when `options.publication === true` and any model group is
   below five. Otherwise it annotates (`1274-1276`).
2. `src/farmbench/validity/gates.ts#evaluateRankedSample` (625-642): passes
   only when the count is a valid integer >= 5 *and* an independently
   recomputed count matches. Emitted for V10 only when `evidence.v10` exists
   (`evaluateValidityGates`, 576-586).
3. `src/farmbench/validity/publish-gate.ts#evidenceFromInput` (172-183)
   always injects `v10` on the publication path (default 0), and
   `#rankedCountFromBoard`/`#readRankedAttemptCount` (186-209) supply the
   count and the verifier (`publish-gate.ts:89`).
4. `src/farmbench/season/cli.ts#runSeasonCli` passes `publication: true` to
   the report unless `--allow-small-sample` (283-290).

## What works

On the two authoritative paths the sample is a hard gate: `farmbench season`
by default refuses to build a rankable report for a model with fewer than five
ranked attempts, and `farmbench publish` fails V10 closed when no board is
supplied (the verifier returns null). The strict profile additionally requires
V10 among the passing gates (`validity/gates.ts#STRICT_RELEASE_GATE_IDS`).

## What is broken

- **RB-05 (Medium).** Everywhere else it is an annotation. The `leaderboard`
  CLI prints a stderr warning and still writes the ranked board
  (`cli/commands/leaderboard.ts:36-43,65-75`); `exportLeaderboard` never
  enables the gate; the default library call only sets the flag.
- **RB-05 (cont.).** The flag is dropped in presentation: the API populates
  `smallSample` (`_elysia/app/src/redact.ts#leaderboardView:272`) but no Astro
  module reads it (grep of `src/_astro` finds nothing), so the dashboard shows
  rank 1 for a one-run model with no caveat.
- **RB-03 (High).** The "independent" recomputation is not independent of the
  submitted value: both come from the same caller-supplied `--board` file.
  `readRankedAttemptCount` (publish-gate.ts:194-209) parses arbitrary JSON,
  silently skips entries without a safe-integer `runCount`, and takes the
  minimum of the remainder; entries lacking `runCount` do not count against
  the gate. The board is not checked against `--attempts` or the season id, so
  an unrelated five-entry board satisfies V10 for a one-run season.
- **RB-06 (Medium).** The default season is unpublishable by construction:
  `--runs` defaults to 1 (`season/cli.ts:725,861`; `manager.ts:34`) while the
  report defaults to `publication: true`. A full season executes and then
  fails report generation with the below-five message (returning 1). The
  warning from `manager.ts#resolveSeasonRunCount` is printed before the run
  but does not stop it.
- **RB-14 (Low).** The threshold is duplicated: `MIN_RANKED_ATTEMPTS` (5) in
  `runner/rankability.ts` and `PILOT_OFFICIAL_N` (5) in `season/pilot.ts` are
  independent literals with no cross-check, and `manager.ts#resolveSeasonRunCount`
  warns against the pilot constant while V10 enforces the rankability one.
- **RB-15 (Low).** The shipped release workflow can never pass V10:
  `scripts/release.ts#RELEASE_COMMANDS` runs `farmbench publish --evidence ...`
  with no `--board` (`release.ts:158-170`), and without a board the V10
  verifier is null, so the gate always fails.

## Fix

1. Make the minimum-sample check the default in `buildLeaderboard` (or
   require an explicit `allowSmallSample: true`), and have `writeLeaderboard`
   refuse a board whose entries carry `smallSample` unless the caller passes
   the opt-out.
2. Render `smallSample` in the season leaderboard UI and the CLI table.
3. Bind `--board` to the season: require `board.seasonId === manifest.seasonId`
   and cross-check its run ids against `--attempts` (or derive the count
   directly from the sealed manifest with `isRankable`). Reject entries missing
   `runCount`.
4. Default `--runs` to `PILOT_OFFICIAL_N` (5) or refuse to start a
   publication-required season below five.
5. Add `--board <season leaderboard>` to the release `validity-publish` step.
