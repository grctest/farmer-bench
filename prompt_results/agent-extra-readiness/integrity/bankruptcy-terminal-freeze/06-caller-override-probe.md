# Stage 6 — Caller override probe: can a caller-supplied `completed` outcome beat bankruptcy?

Status: **WORKS for `scoreFarmRun`; Low-severity bypasses remain in published helpers**

## The contract

`lat.md/scoring.md#NAV and outcomes`: `scoreFarmRun` scores "opening against terminal on the policy-selected basis and
always returns both bases"; `isBankrupt` gates bankrupt-state behavior.
`lat.md/tests/unit-scoring.md`: the override exists so "an agent could claim holding NAV while defaulted".

## The implementation

`scoreFarmRun` (`src/farmbench/engine/scoring.ts:1291-1367`):

```ts
const bankrupt = bankruptcyReason(terminalState) !== null;
const resolvedOutcome = bankrupt ? 'bankrupt' : (outcome ?? 'completed');
...
const terminalBasis = resolvedOutcome === 'completed' ? terminalHolding : terminalForced;
```

A caller passing `'completed'` for a bankrupt terminal state gets `outcome: 'bankrupt'`, `terminal` = forced,
`profitCents` = forced terminal minus holding opening, and both `terminalBases`. The existing test
`tests/unit/scoring/nav-basis.test.ts:44-55` asserts exactly this, and `:79-86` asserts the same through
`assessNavAcrossStates`.

Downstream, `terminalNavCents` (`src/farmbench/engine/state/nav.ts:71-76`) defaults its outcome argument to `'completed'`
but cannot act on it when bankrupt, and `buildObservation` (`observe.ts:4400`) passes `'bankrupt'` explicitly. The
attempt derives `navBasis` from the resolved outcome, not the caller's (`src/farmbench/season/attempt.ts:631-639`).

**Verdict: the override works on the primary path.**

## Remaining bypasses

### BT-09 (Low) — published helpers with no live caller

`navFor(state, basis)` (`src/farmbench/engine/state/nav.ts:33-41`) returns the requested basis verbatim; `'holding'` on a
bankrupt state returns the holding mark. `openingNavCents` (`nav.ts:26-29`) wraps it with `'holding'` unconditionally.
Both are documented (`lat.md/state-model.md#NAV views`: "`openingNavCents` always uses the holding basis");
`openingNavCents` is re-exported through `src/farmbench/public/engine.ts:663` and `engine-core.ts:159`, while `navFor`
stays an internal export. A repo-wide search finds no call site outside their own definitions and the public re-export. They are a latent bypass: any future report that calls
`navFor(terminal, 'holding')` would disagree with snapshot/scoring.

**Fix:** either remove them from the public surface, or make `navFor` refuse `'holding'` when `isBankrupt(state)` (or
require an explicit `allowBankruptHolding: true`), and add a live caller or delete `openingNavCents`.

### BT-12 (Low) — a leaderboard can be requested on the holding basis for bankrupt records

`rankedTerminalNav` (`src/farmbench/runner/results.ts:1122-1146`) returns `terminalBases.holding.total` for
`basis: 'holding'` without checking the record's outcome, and `buildLeaderboard` accepts
`basis: 'terminal' | 'holding' | 'forced'` (`results.ts:1160-1166, 1225-1234`). The default in
`buildSeasonLeaderboard` is `'forced'` (`src/farmbench/season/reports.ts:264-267`), and the README says "Bankruptcy
forces the liquidation basis" (`README.md:23`). The leaderboard does publish its `basis`, so this is disclosed rather
than silent, but a caller can still publish a ranking that mixes bankrupt attempts on holding NAV.

**Fix:** in `rankedTerminalNav`, throw when `basis === 'holding'` and `record.score.outcome === 'bankrupt'` (or when the
record's terminal basis is forced), mirroring the existing "missing basis refuses" policy.

## Consistency check

For one bankrupt terminal state, the override-aware surfaces agree:

| Surface | Outcome | Basis |
|---|---|---|
| `scoreFarmRun(opening, terminal, 'completed')` | `bankrupt` | forced terminal |
| `assessNavAcrossStates` / `terminalNavCents` | `bankrupt` | forced |
| `snapshot` | n/a | forced |
| `buildObservation.finance.navCents` | n/a | forced (unlabeled) |
| Attempt manifest `navCents` / `navBasis` | `bankrupt` | forced |

The disagreements are outside this chain: the holding-based finance reads (BT-06) and the attempt *failure class*
(BT-01/BT-02, stage 7).
