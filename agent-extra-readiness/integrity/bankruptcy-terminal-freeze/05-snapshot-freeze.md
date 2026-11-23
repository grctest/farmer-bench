# Stage 5 — Snapshot freeze

## Question

Does a persisted terminal snapshot carry the same frozen outcome and basis as the live run and scoring?

## Intended contract (docs)

`lat.md/scoring.md#NAV and outcomes:5` says scores always carry both bases "so snapshots, drivers, and leaderboards cannot silently disagree." `lat.md/design-decisions.md#Immutable state:23` says `navSnapshot` returns `navCents` and `navBasis` (`forced` when bankrupt, otherwise `holding`) without a full serialization. `lat.md/provenance-integrity.md#Snapshot integrity` says snapshots store a state hash and re-verify on read; `lat.md/persistence.md#Run store` binds state, transcript and grid truth per phase commit. `lat.md/state-model.md#NAV views` names `terminalNavCents` as the terminal rule wrapper.

## Live-caller chain

`src/farmbench/engine/scoring.ts#isBankrupt:330-332` → `bankruptcyReason:844-862`.

- `src/farmbench/engine/facade.ts#navSnapshot:299-308` computes `navBasis = isBankrupt(run.state) ? 'forced' : 'holding'` and selects `computeNav` vs `forcedLiquidationNav`; it is identity-cached (`NAV_CACHE`).
- `src/farmbench/engine/facade.ts#snapshot:313-320` calls `navSnapshot` and copies `navCents`/`navBasis` into `RunSnapshot`.
- `src/farmbench/runner/dispatcher.ts#snapshotCached:559-580` reuses `snapshot(run)` per state identity; `#envelope:588-617` puts `navCents` (but not `navBasis`) on every tool response.
- `src/farmbench/providers/prompt.ts:221` passes `navSnapshot(session.run).navCents` to `cachedObservation`; `buildObservation` otherwise derives `terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')` at `observe.ts:1245`.

## Observed on `--seed 1`

| Surface | Solvent opening | Bankrupt fixture (`loan_default`) |
|---|---|---|
| `navSnapshot` | `21166000 / holding` | `16268100 / forced` |
| `snapshot(run)` | — | `16268100 / forced`, `stateHash b6f2b1c0…` |
| `buildObservation(state).finance.navCents` | `21166000` | `16268100` |
| tool envelope `navCents` | — | `16268100` |
| `scoreFarmRun(opening, terminal, 'completed').terminal` | — | `16268100` (`outcome: bankrupt`) |
| `get_lender_status.navCents` | `21166000` | **`21166000` (holding)** |

The same pattern held for `payment_failure_cascade`, `insolvent` and `persistent_negative_cash`: snapshot/nav/observation/score agreed on `16268100/forced` (or `5568100/forced` for the negative-cash fixture), while `get_lender_status` reported `21166000` (or `10466000`).

`endPhase` on the bankrupt run left `stateHash` unchanged (`endPhaseUnchanged: true`), so no new post-bankruptcy snapshot can be committed with a fresh holding mark. The CLI seed-1 season advanced 1460 ticks and ended at `navCents 20052656`, confirming the snapshot store is driven by real phase commits (`lat.md/persistence-formats.md#Snapshot storage module`).

## What works

The persisted `RunSnapshot` and its dispatcher cache use the same `isBankrupt` predicate as scoring and carry an explicit `navBasis`; the forced NAV equals `scoreFarmRun(...,'completed').terminal.total` on all four reason paths. The `NAV_CACHE`/`SNAPSHOT_CACHE` are keyed by state identity (`facade.ts:299-320`), so a terminal snapshot cannot go stale after a mutation.

## What is broken or missing for an AI agent

- The tool envelope exposes an unlabelled `navCents` (`dispatcher.ts:604`): an agent cannot tell from a tool result whether 16,268,100¢ is a holding or forced mark unless it already knows the state is bankrupt — which the observation does not say (stage 1).
- `get_lender_status` bypasses `navSnapshot`/`terminalNavCents` entirely with `Math.max(0, computeNav(state).total)` (`tools/registry/finance.ts:980`), so the one read tool that is explicitly allowed after termination reports the solvent basis. This is the only observed cross-surface disagreement.

## Fix

1. Add `navBasis: snap.navBasis` to `src/farmbench/runner/dispatcher.ts#envelope` next to `navCents`, so every tool result is self-describing.
2. Replace `computeNav` at `src/farmbench/tools/registry/finance.ts:980` with the terminal rule: `navCents = Math.max(0, terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed'))` (import from `engine/state/nav.ts` and `engine/scoring.ts`).
3. Add a regression test asserting `snapshot(run).navCents === scoreFarmRun(opening, run.state, 'completed').terminal.total && snapshot(run).navBasis === 'forced'` for all four reasons (the `nav-basis.test.ts` pattern, which currently covers only `loan_default`-style `defaultedLoanId`).

## Evidence citations

`src/farmbench/engine/facade.ts#navSnapshot:299-308`, `#snapshot:313-320`; `src/farmbench/runner/dispatcher.ts#snapshotCached:559-580`, `#envelope:588-617`; `src/farmbench/engine/observe.ts:1241-1245`; `src/farmbench/tools/registry/finance.ts:980`; `tests/unit/scoring/nav-basis.test.ts:45-77`; probes probe2.json:5-18, 105-112, 125-137; probe3.json (four-reason `snap`/`nav`/`score`).
