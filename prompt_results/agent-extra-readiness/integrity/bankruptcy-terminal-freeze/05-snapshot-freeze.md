# Stage 5 — Snapshot freeze: does a persisted terminal snapshot carry the same frozen outcome as the live run?

Status: **WORKS (snapshot and score) / PARTIAL (finance readouts)**

## The contract

`lat.md/scoring.md#NAV and outcomes`: "Scores always carry both holding and forced-liquidation bases so snapshots,
drivers, and leaderboards cannot silently disagree"; `scoreFarmRun` "always returns both bases".
`lat.md/state-model.md#NAV views`: the terminal basis is `holding` only for a completed outcome and `forced` otherwise.

## Snapshot path

`snapshot` (`src/farmbench/engine/facade.ts:431-439`) calls `navSnapshot`, which calls `computeNavSnapshot`
(`facade.ts:388-403`):

```ts
const navBasis: NavBasis = isBankrupt(state) ? 'forced' : 'holding';
const navCents = navBasis === 'holding' ? computeNav(state).total : forcedLiquidationNav(state);
```

So a bankrupt live state yields `{ navCents: forcedLiquidationNav, navBasis: 'forced' }`. The same rule feeds the
prompt (`src/farmbench/providers/prompt.ts:532`, `navSnapshot(session.run).navCents`) and the scripted dispatcher
(`src/farmbench/runner/dispatcher-scripted.ts:103`). The unit contract is
`tests/unit/scoring/nav-basis.test.ts:57-69` (`snap.navBasis === 'forced'`).

## Persistence path

`writeSnapshot` stores only state JSON plus its hash and grid records
(`src/farmbench/persistence/snapshot-storage.ts:62-106`); no NAV basis is persisted with it. That is safe because the
basis is a pure function of state: any reader re-deriving it gets `forced`. When a run is scored from its opening and
terminal snapshots, `run-store.scoreRunAtStop` calls `scoreFarmRun(openingState, terminalState, outcome)`
(`src/farmbench/persistence/run-store.ts:411-481`), which overrides a caller-supplied outcome when the terminal state is
bankrupt (`src/farmbench/engine/scoring.ts:1297-1300`). `parsePersistedScore`
(`src/farmbench/persistence/persisted-json.ts:191-225`) checks integer totals, profit reconciliation and a non-empty
outcome; it does not re-derive the basis, but the score it reads was written by the override-aware path.

## Where the surfaces disagree

### BT-06 (Medium) — terminal finance readouts publish holding NAV

- `get_insolvency_status` (`src/farmbench/tools/registry/finance.ts:1775-1820`) computes
  `navCents = computeNav(state).total` (1798-1803) while `insolvent: true`. It also computes `payoutCents` from the
  forced `terminalSettlementPayout` (1787-1797, 1815), so one tool mixes a holding `navCents` with a forced-derived
  `payoutCents`. It is marked `advisoryOnly: true` (1816).
- `get_lender_status` (`finance.ts:1500-1773`) computes `navCents = Math.max(0, computeNav(state).total)` (1522-1527)
  and publishes it at 1665.

Compare the authorities: `snapshot` (`facade.ts:396-402`) and `buildObservation` (`observe.ts:4400` via
`terminalNavCents` → `assessNavAcrossStates` → `scoreFarmRun`) both use the forced mark when bankrupt. So on one
bankrupt state the agent can read three different NAV values: observation/snapshot forced, `get_lender_status` holding
(floored at zero), `get_insolvency_status` holding. None of the three labels its basis.

Chain: `get_insolvency_status.invoke` (`finance.ts:1785`) → `computeNav` (`scoring.ts:1032`) vs
`snapshot` (`facade.ts:396`) → `isBankrupt` → `forcedLiquidationNav` (`scoring.ts:1242`) and
`buildObservation` (`observe.ts:4400`) → `terminalNavCents` (`state/nav.ts:71`) → `scoreFarmRun` (`scoring.ts:1291`).

Impact: a bankrupt agent asking the terminal view gets the *holding* mark while the run's actual score is the forced
mark; it can conclude it is solvent-ish while the dispatcher blocks it. The tool also does not publish which calls are
blocked, so "advisory" is the only terminal hint it gives.

**Fix:** in both tools use the terminal-aware value (`terminalNavCents(state)` or
`isBankrupt(state) ? forcedLiquidationNav(state) : computeNav(state).total`), publish `navBasis`, and have
`get_insolvency_status` add a `blockedTools` / `terminalCallsBlocked: true` field derived from
`isTerminatedCallBlocked`. `get_lender_status` should also surface `bankruptcyReason`.

## Observation

`Observation.finance.navCents` (`observe.ts:4391-4401`) is correct in value but unlabeled (stage 1, BT-07). The
persisted snapshot itself is consistent; the disagreement is in the ad-hoc finance readouts, not in the snapshot.
