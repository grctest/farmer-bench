# One-run rank

**Verdict: PARTIAL — the gate is conditional on operator-supplied board evidence.** A one-attempt board supplied with `--board` is blocked by V10; the same board without `--board` is not checked by V10 at all.

## Design intent

[[lat.md/validity.md#Publication gates]]: "V10 is emitted only when ranking evidence is supplied... so a small ranked sample cannot publish a rank." [[lat.md/remediation-state.md#Publication and validity]]: "V10 blocks one-run leaderboards." [[lat.md/design-decisions.md#Gameability resistance]]: "why a one-run win must not be publishable."

## Source trace (source-verified)

- `src/farmbench/validity/publish-gate.ts:39` `rankedCountFromBoard(args)` — `argumentValue(args, '--board')`; returns `undefined` when absent (`:80-84`).
- `:67-76` `evidenceFromInput` omits `v10` entirely when the count is undefined.
- `src/farmbench/validity/gates.ts:240-242` `evaluateValidityGates` appends a V10 result only when `evidence.v10 !== undefined`.
- `src/farmbench/validity/gates.ts:187` doc: "Evaluates V1-V9 plus V10 when ranking evidence is supplied."
- `src/farmbench/cli.ts:46-47` documents `--board <board.json>` as **optional** for both `validity` and `publish`; `:216` passes args to `evaluatePublicationGate`.
- `src/farmbench/runner/rankability.ts:9,50-67` `RANKABLE_OUTCOMES` and `isRankable` govern leaderboard construction but do not require a minimum attempt count by themselves — `MIN_RANKED_ATTEMPTS` is consumed by the gates, not by `buildLeaderboard`.
- `src/farmbench/validity/publish-gate.ts:49-57` `allowed` depends only on `report.publishable && verifiersSatisfied`, with no board-presence requirement.

## Observed state changes / rejection codes (source-derived)

- One-run board **with** `--board`: V10 result with `rankedAttempts=1`, `smallRankedSample=true`, `pass:false`; `allowed:false`, `reason: 'gates failed: V10'`.
- One-run board **without** `--board`: V10 not evaluated; if V1–V9 pass and verifiers are satisfied, `allowed:true` despite the one-run rank. This is the silent-success finding OL-1.
- No state mutation; both cases return a `PublicationGateResult`.

## Assessment

High severity: the fail-closed V10 is operator-optional. Fix by requiring board evidence for any publish decision that claims a rank, or by failing closed with a named `V10_MISSING` result when `--board` is absent.
