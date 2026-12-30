# 08 — Settlement and evidence: does the value land in cash/ledger/NAV?

## Contract (lat.md)

`lat.md/scoring.md`: "`terminalSettlementPosting` calls
`terminalSettlementPayout` only on the forced-liquidation basis, returning
balanced ledger entries and the resulting cash; holding attempts post
nothing." `terminalSettlementPayout` discounts deferred receivables and runs
`insolvencyRecovery` before paying residual assets.

## What the code does

- `terminalSettlementPayout` (`src/farmbench/engine/scoring.ts:1825`) computes
  the forced liquidation total, deferred-sale clawback, accrued liabilities and
  the insolvency recovery order; `payoutCents` is
  `max(0, min(grossPayoutCents, residualAssetsCents))` when the liquidation
  window is open.
- `terminalSettlementPosting` (`src/farmbench/season/attempt.ts:198`) returns
  `{ settlement, ledgerEntries, cashAfterCents }` — the entries are
  `cash debit / capital_gains credit` for the payout. It is called at
  `attempt.ts:639` and stored on the attempt manifest as `terminalSettlement`
  (`attempt.ts:657`).
- **The posting is never applied.** `terminalSettlementPosting` does not call
  `postLedgerEntry` and returns a new object without mutating `state`; grep of
  `src/` shows no consumer of `terminalSettlement` outside `season/attempt.ts`.
  `scoreFarmRun` scores the pre-settlement state, and `state.finance.cashCents`
  is never increased by the payout.
- `get_insolvency_status` (`tools/registry/finance.ts:1862`) is a read-only
  advisory that sets `advisoryOnly: true` and returns `payoutCents: 0` while
  solvent.

## Evidence class

- `source-verified` (caller chain above; manifest field has zero consumers).
- `runtime-probed` (seed 1, day 1):
  - `get_insolvency_status` → `{ insolvent: false, navCents: 22137700,
    payoutCents: 0, advisoryOnly: true }`.
  - `get_observation` exposed `finance.navCents` and `navBasis`, but no
    settlement/forced-liquidation readout.

## Full 365-day run status (blocker)

A fixed-seed 365-day year was attempted two ways:
- `bun src/farmbench/cli.ts run --seed 1 --driver scripted_farm_year
  --execution-path dispatcher --years 1` — timed out at 180s after
  `run started` (no terminal manifest produced).
- A direct engine loop of 1,460 `endPhase` calls (`createRun` → `endPhase`)
  on seed 1 — timed out at 150s before `yearIndex` rolled to 1.

So the end-of-year settlement was not observed live in this environment; the
settlement evidence above is static plus fixed-seed day-1 dispatcher probes.
The blocker is runtime cost, not a missing code path.

## Status

- Evidence class: `source-verified` + `runtime-probed` (day 1)
- **Finding (HIGH, F3):** the forced-settlement ledger posting exists only in
  the attempt manifest and is never written to the farm ledger or cash. A
  bankrupt farm is scored on the forced mark, but the settlement payout does
  not actually settle anywhere in state.
- **Finding (MEDIUM, F5):** `get_insolvency_status` is a notice-only/advisory
  readout with `advisoryOnly: true` and a different NAV figure than
  `get_nav_breakdown` and `get_observation`.
