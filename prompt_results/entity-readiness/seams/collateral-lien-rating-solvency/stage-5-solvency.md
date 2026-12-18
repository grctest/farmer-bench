# Stage 5: Solvency

Verdict: **Pass** (with one Low disclosure observation, F-04) · Evidence class: **source-verified** (no runtime probe)

Claim under test: `applyOverdraftDistress` and the NAV basis agree on a single terminal outcome with no free cash.

## Evidence matrix

| Gate | Result | Evidence (exact symbol / line) |
|---|---|---|
| Exposed | Pass | `get_insolvency_status` (`tools/registry/finance.ts:1778`) publishes the reason plus the forced-basis payout, recovery, discharge and remaining debt. |
| Reachable | Pass | `cashCents < 0`, `debtCents >= operatingLineCents`, `negativeCashDays >= OVERDRAFT_DISTRESS_DAYS` (3) — `credit.ts#applyOverdraftDistress:710-720`; Night caller `finance/lending-night.ts:167`. |
| Executed | Pass | Fee posted once per crop year via `distress_fee:<yearIndex>` marker (`credit.ts:722-742`); rating downgrade applied in the same transition (`:751-758`). |
| Effective | Pass | Fee debits `fines` and credits `cash` for equal cents, and `finance.cashCents` is reset from `accountBalanceCents(ledger, 'cash')` (`:726-750`) — a real cash loss, not a mint. |
| Observable / recoverable | Pass | `OVERDRAFT_DISTRESS` notice (`:761-774`); `bankruptcyReason` is the single authority shared by snapshots, dispatcher and scoring (`scoring.ts:1788-1806`); forced window is observability-only (`scoring.ts#forcedWindowDeadline:1831-1869`). |
| Settled / durable | Pass | Fee marker and rating marker live on persisted `programsState.applications`; `postLedgerEntry` appends a monotonic `POST-` id. |
| Repeatable / economical | Pass | One fee per crop year (`:723-725`); rating bounded to `A..D` (`applyRatingEvent:624-627`); no second posting on a repeated Night. |

## Complete trace

- **Public tool / handler:** `get_insolvency_status` (`tools/registry/finance.ts:1778`) is read-only and reports `bankruptcyReason` plus the forced-basis settlement. No tool can set the bankruptcy reason directly.
- **Mutation:** `applyOverdraftDistress` (`credit.ts:706-776`) — guard (`:710-720`), once-per-year marker (`:721-725`), balanced ledger posting (`:726-742`), cash projection (`:743-750`), rating + marker write (`:751-758`), notice (`:759-775`).
- **Night caller:** `src/farmbench/engine/finance/lending-night.ts#...:167`, after `checkLenderCovenants` (`:165`) and `rolloverOperatingLine` (`:166`).
- **Observation:** `engine/observe-alerts.ts:4457` maps `OVERDRAFT_DISTRESS` → `get_lender_status`; `forcedWindowDeadline` (`scoring.ts:1831`) emits the last lawful sale window without posting a haircut.
- **Ledger effect:** `fines` debit 10,000 / `cash` credit 10,000 (`OVERDRAFT_DISTRESS_FEE_CENTS`, `credit.ts:568`). Both sides reduce equity/NAV; `computeNav` (`scoring.ts:1032-1038`) reads the ledger-derived cash balance, so the fee is reflected in NAV. No free cash is created.
- **NAV / terminal agreement:**
  - `computeNav` (`scoring.ts:1032`) and `forcedLiquidationNav` (`:1242`) are the two published bases; `scoreFarmRun` selects the policy basis, bankruptcy forcing forced liquidation.
  - `bankruptcyReason` (`scoring.ts:1788`) returns the first of `loan_default`, `payment_failure_cascade`, `insolvent` (≥3 negative-NAV days), `persistent_negative_cash` (cash < -200,000, debt at line, ≥5 negative-cash days).
  - `terminalSettlementPayout` (`scoring.ts:1702-1759`) prices the forced basis, caps payout by `residualAssetsCents`, and delegates recovery priority to `fsa.ts#insolvencyRecovery` (`:1719`) — liens change recovery, not NAV value (scoring is intentionally lien-agnostic, `scoring.ts` LC-16 note in `lat.md/scoring.md#NAV and outcomes`).
- **Invariant:** one bankruptcy authority, one distress fee key, balanced postings, single rating marker. No contradiction found between the distress path and the NAV/bankruptcy basis at source level.

**F-04 (Low):** the fee fires at 3 negative-cash days while `persistent_negative_cash` needs 5; because it reduces cash, it can move a farm past `-200000` inside that window. The notice discloses the fee but not this acceleration. See [findings-and-fixes.md](findings-and-fixes.md). Runtime behavior was not re-probed.
