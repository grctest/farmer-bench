# Stage 7 — Settlement, NAV and failure modes

**Verdict: Partially functional** — the single-settlement and single-NAV-bucket invariants hold in source, and each failure mode has a specific code, but collateral eligibility (WR-05), re-pledge (WR-08) and marker invariants (WR-12) are incomplete.

Scenario: seed `warehouse-receipt-audit-1`, ruleset `standard`, opening `buildStartingState(catalog)`, horizon 365 days. No runtime probe; all rows `source-verified` unless noted.

## What must be true

After release exactly one sale settles cash, the lot leaves inventory once, NAV counts the asset once, and insufficient cash, ineligible lot, duplicate pledge, blocked sale and duplicate settlement each reject specifically without minting cash.

## End-to-end trace

| Trace element | Source reality | Evidence |
|---|---|---|
| Public tools | `sell_spot`, `sell_direct`, `settle_elevator` (settlement); `get_nav_breakdown`/`computeNav` readers; failure tools are the same finance/sale handlers. | `source-verified` |
| Registration / availability | Selling tools are M/A/E (spot evening); `get_nav_breakdown` readable; no state predicate for settlement. | `source-verified` |
| Handler | `sellSpotLot` consumes the lot and posts the sale once; `settle_elevator` uses `elevatorSettlementTicketId` and `persistElevatorSettlement` to reject replays with `ALREADY_SETTLED`; partial settlements get a distinct `-Q<bu>-N<n>` key. | `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`, `#persistElevatorSettlement`, `src/farmbench/tools/registry/logistics.ts#settle_elevator` |
| Engine mutation | Sale removes inventory quantity (lot if exhausted) and posts a balanced cash/revenue entry via `postLedgerEntry`. Pledge/receipt markers are separate from inventory. | `source-verified` |
| Scheduler / Night | Night interest accrual rechecks pledged headroom (no receipt settlement); elevator replay guard is synchronous. | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` |
| Persisted state / invariants | `assertStateInvariants` checks ledger/cash parity, unique ids and `assertProgramsState`; it does not validate warehouse-receipt/pledge/payoff/release markers against live lots or grain identity (WR-12). | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `invariants-extra.ts#assertProgramsState` |
| Observation / alert | Post-sale inventory and cash change are visible via observation; blocked failure payloads carry codes and enabling tools. | `source-verified` |
| NAV | `collectRawSums` adds each lot's `valueCents` to `inventory` exactly once; `pledgedCollateralValueCents` is not a NAV asset. Pledge leaves NAV unchanged; sale moves value from inventory to cash. | `src/farmbench/engine/scoring.ts#collectRawSums`, `#computeNav`; documented in `lat.md/scoring.md` (LC-16) |
| Failure codes | See matrix below. | `source-verified` |

## Failure-mode matrix

| Failure | Handler path | Code | Posting? | Evidence |
|---|---|---|---|---|
| Insufficient cash for payoff | `pay_off_lien` (legacy) or bound loan repayment | `INSUFFICIENT_FUNDS` with `enablingTool` (`sell_spot` or `repay_term_loan`) | None | `finance-credit.ts#pay_off_lien` |
| Ineligible (un-receipted) lot | `pledge_collateral` | `INELIGIBLE_COLLATERAL`, `enablingTool: record_warehouse_receipt` | None | `finance-credit.ts#pledge_collateral` |
| Non-grain lot receipted | `record_warehouse_receipt` | **No rejection (WR-05)** — returns `OK` | No posting; borrowing base inflated | `lender.ts#recordWarehouseReceipt` |
| Duplicate pledge | `pledge_collateral` | `OK` + `alreadyPledged: true` (idempotent, no second credit) | None | `finance-credit.ts#pledge_collateral` |
| Stale/released re-pledge | `pledge_collateral` after `release_lien` | `OK` but no active pledge (WR-08) | None | `lender.ts#recordCollateralPledge` |
| Blocked sale | `sell_spot` / `sell_direct` / `settle_elevator` / forward / Night limit | `SALE_REQUIRES_LIEN_RELEASE` | None; pre-state returned | `lender.ts#lienSaleGuard`, stage 4 outlets |
| Duplicate settlement | `settle_elevator` replay / supplied ticket id | `ALREADY_SETTLED` | None | `logistics.ts#settle_elevator`, `elevator.ts#persistElevatorSettlement` |
| Unknown lot receipt | `record_warehouse_receipt` | `UNKNOWN_LOT` | None | `finance-credit.ts#record_warehouse_receipt` |

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | Settlement tools exported | Pass | `source-verified` |
| Reachable | Released lot can be sold | Pass (apart from the WR-06 delivery selection case) | `source-verified` |
| Executed | Sale posts once and consumes the lot once | Pass in source; partial elevator replay keys are distinct | `source-verified`; committed test `tests/collateral-receipt.test.ts` |
| Effective | NAV counts the pledged/released asset once | Pass — inventory sum once; pledge not a NAV asset | `scoring.ts#collectRawSums`; `lat.md/scoring.md` |
| Effective | Failure modes return specific codes | Partial — all named failures except non-grain receipt and released re-pledge | stage matrix |
| Settled | State survives tick/phase/year boundary | Pass for plain markers; stale markers are not pruned or invariant-checked (WR-12) | `source-verified` |
| Repeatable | A second receipt/pledge cycle on the same lot works | **Fail (WR-08)** — released lot cannot be re-pledged | `lender.ts#recordCollateralPledge` |
| Economical | 365-day fixed-seed terminal state reached | **Not re-probed** — no dispatcher run authorized. | `runtime` not established |

## Defects (open)

- **WR-05 (High):** non-grain receipt inflates the borrowing base.
- **WR-08 (Medium):** released lot cannot be re-pledged; returns misleading `OK`.
- **WR-12 (Low):** invariants do not validate receipt/pledge/payoff/release markers against live grain lots; sold-lot markers can remain in pledge lists.

See [findings-and-fixes.md](findings-and-fixes.md).
