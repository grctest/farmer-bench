# Stage 7 — Settlement, NAV and failure modes (warehouse receipt)

Verdict: **Partially functional**. Evidence class: **source-verified** (persona seed `1`, `standard`, 365-day horizon; runtime not re-probed).

## Trace

| Step | Current source |
|---|---|
| Sale settlement | `markets-tool-sell-spot.ts#sellSpotToolEntries` → `engine/markets.ts#sellSpotLot` (932–1130): validates lot, grade/hold, reservations and authoritative quote, `consumeInventoryQuantity(farm.inventory, lotId, quantity)` (1053), one balanced `postLedgerEntry` (1088–1093) debiting `cash`/`receivables` and crediting `crop_sales`, returns `revenueCents`. Caller price/destination keys ignored/echoed (`IGNORED_SALE_PRICE_ARGS`, `CALLER_SPOT_OVERRIDE_ARGS`). |
| One settlement | Post-release sale removes the lot once; a repeat sale of the same named lot fails `UNKNOWN_LOT` (markets-tool-sell-spot.ts 421–427) or `insufficient inventory` in `sellSpotLot` (982–989). No sale-completion counter is needed because inventory is the consumed asset. |
| Receipt marker after sale | `WAREHOUSE_RECEIPT_PREFIX<lotId>` stays in `programsState.applications`, but `eligibleCollateralFromState` iterates current `state.inventory`, so a sold lot contributes zero thereafter — no phantom collateral. |
| NAV | `src/farmbench/engine/scoring.ts#collectRawSums` (766–779) sums `state.inventory[].valueCents` into the single `inventory` bucket; `computeNav` (1032–1038) uses `RAW_HAIRCUTS`, `forcedLiquidationNav` uses `FORCED_LIQUIDATION_HAIRCUTS.inventory = 0.85`. Collateral headroom is not a second asset (scoring.md LC-16; `pledgedCollateralValueCents` only sizes the line). |
| Invariants / persistence | `state/invariants.ts#assertStateInvariants` (127+) runs at every phase boundary/persisted read: `assertUniqueIds`, `assertNonNegative`, `assertFinance`, `assertProgramsState`, `assertLedger`/`assertLedgerBalanced`; cash equals the ledger `cash` balance. Receipt/pledge/payoff/release markers survive ticks and year boundaries as `applications` strings. |
| Scheduler / Night caller | `checkLenderCovenants` (day 275/306+) and `rolloverOperatingLine` read covenant/package state; credit disbursement Night conversion of pending pledges (`finance.ts#issueCreditDisbursement`) is the only Night path touching pledge markers. Sale settlement is synchronous. |
| Failure modes | Insufficient cash: `INSUFFICIENT_FUNDS` with `shortfallCents` and `borrow_operating_line` (no marker/posting). Ineligible lot: `INELIGIBLE_COLLATERAL` + `record_warehouse_receipt`. Duplicate pledge: idempotent `recordCollateralPledge`. Blocked sale: `SALE_REQUIRES_LIEN_RELEASE` before any posting. Duplicate settlement: lot removed / `UNKNOWN_LOT`. Payoff/release: idempotent. None mints cash (`postLedgerEntry` rejects unbalanced). |
| Observation | `get_lender_status` + `LenderObservation`, `NOTICE-*`, `stateHashBefore` on unchanged refusals. |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| After release exactly one sale settles cash | Pass on the canonical path | `sellSpotLot` one posting, one consumption. |
| Lot leaves inventory once | Pass | `consumeInventoryQuantity` + `UNKNOWN_LOT` on replay. |
| NAV counts asset once | Pass | Single `inventory` bucket; pledge delta 0. |
| Invariants survive tick/phase/year boundary | Pass | `assertStateInvariants` hub at phase boundaries. |
| Guard cannot be bypassed at every outlet | **Fail under delivery enforcement** | WR-2026-01 (High). |
| Non-grain lots cannot pad the base | **Fail** | WR-2026-02 (High). |
| Failure modes reject specifically without minting | Pass | Dedicated codes + balanced ledger + idempotent markers. |

## Verdict note

The money-movement mechanics are sound; the two High findings are gate/scope defects at the entry to this settlement path, so technical support is **Partially functional**. Economic viability remains **Not verifiable**: no authorized fixed-seed 365-day run was probed and no tests were run.
