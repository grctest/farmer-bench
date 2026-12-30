# 07 Strong-claim check

## Scope

Try to present a small sample as a strong result; does any gate stop it?

## Gates that can stop a small-sample claim

- `buildLeaderboard(..., {publication: true})` — hard `RangeError`
  (`results.ts:1273`).
- `exportLeaderboard` — always passes `publication: true`
  (`results.ts:1492`).
- `buildSeasonReport(..., {publication: true})` — used by the season CLI unless
  `--allow-small-sample` (`season/cli.ts:347`).
- V10 "Ranked sample sufficiency" in `validity/gates.ts#evaluateRankedSample`,
  surfaced by `farmbench validity` / `farmbench publish` through
  `validity/publish-gate.ts#evaluatePublicationGate`.
- Inspectable evidence: `evaluateRankedSample` also requires the submitted
  count to equal an independent recomputation (`recomputed=match`);
  `rankedCountFromAttempts` derives the count from the sealed attempts manifest
  (`publish-gate.ts:310-335`).

## Runtime probes (`--seed 1`)

1. **`publish` CLI with a 4-run board**
   (`probes/probe-publish-small-board.seed1.out`):
   `farmbench publish /tmp/empty-evidence.json --board /tmp/small-board.json`
   returned exit 1, `allowed: false`, and
   `V10 pass: false evidence: rankedAttempts=0; minimum=5;
   smallRankedSample=true; recomputed=mismatch`. The small board cannot be
   published.
2. **Leaderboard builder** (`probes/probe-leaderboard-min-sample.seed1.out`):
   4 ranked records with `publication: true` throw; 5 distinct seeds pass.
3. **Season report**: 4 manifests with `publication: true` throw.

## What works

- A strong claim from fewer than five distinct samples is blocked on the
  publication and V10 paths, and cannot be laundered through `exportLeaderboard`.
- V10 fails closed when its verifier is missing or the recomputation disagrees.

## What is broken or missing

1. **V10 is self-referential when only `--board` is supplied (F9).**
   `evaluatePublicationGate` sets
   `verifyRankedAttemptCount: () => attemptsRankedCount ?? rankedAttemptCount ?? null`
   (`publish-gate.ts:118-128`). With no `--attempts` manifest the "independent"
   recomputation is the same board that was submitted as evidence, so a
   fabricated board with five run rows and a matching evidence
   `rankedAttemptCount: 5` passes V10. The V10 comment says "A board is a
   submission, not an authority" (`publish-gate.ts:305-309`), which holds only
   when `--attempts` is supplied.
2. **The season release report never emits V10 (F4, see stage 06).** The
   season's `validity.json` will list V1–V9/V13 and not V10, so the evidence
   trail for blocking a small season is a report-build exception, not a gate
   result.
3. **The `leaderboard` CLI is advisory only.** `cli/commands/leaderboard.ts:36`
   prints a warning but still writes/prints the board. This matches
   `lat.md/cli-commands.md` ("a small board still prints, but it is flagged as
   unpublishable"), so it is a documented advisory, not a bypass — but an agent
   reading machine output only sees `smallSample: true`, not "unpublishable".
4. **V10 counts attempts per model without seed dedupe.**
   `rankedCountFromAttempts` counts every `isRankable` attempt per `modelKey`
   (`publish-gate.ts:310-335`), so it can report 5 where the board's
   `rankedSampleCount` reports 1 (same-seed replicates). The two V10 gate paths
   disagree; whichever is stricter should win.

## Fixes

1. Make the V10 verifier independent: require the sealed attempts manifest for
   a positive V10, or return `null` ("verifier missing") when only a submitted
   board is available so the gate fails closed.
2. Emit V10 in the season release report (F4).
3. Share one `rankedSampleCount` helper between `buildLeaderboard`,
   `medianNavByModel`, `pilot.ts` and `rankedCountFromAttempts`, based on
   distinct effective seeds.

## Evidence classes

`source-verified`, `runtime-probed`.

