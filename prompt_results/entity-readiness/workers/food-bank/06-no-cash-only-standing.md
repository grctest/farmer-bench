# 06 — Payroll analogue: no cash, only standing

**Scope.** A product donation posts no cash and no receivable; inventory debit
is a genuine transfer; scoring and invariants treat the lot as removed without
revenue; no path turns a donation into cash or a second sale.

**Stage verdict: Fully functional** (source-verified).

## Trace

| Element | Exact source |
|---|---|
| Product branch ledger | No `postLedgerEntry` call anywhere in the product branch (`registry/community.ts` lines ~1450–1580). |
| Inventory mutation | `state.inventory` row quantity reduced by `quantity`; `valueCents` set to 0 when full or reduced proportionally |
| Standing mutation | `commitDonation(..., 8, 'product donated', transferId, quantity, {lotId, productId, quantity})` |
| Cash branch ledger | `applyCashLedger(..., amountCents, 'charity', 'debit')` → `postLedgerEntry` with `charity` debit / `cash` credit; `CHART_OF_ACCOUNTS` has `charity` as an expense account |
| No receivable / other income | Cash branch touches only `charity` and `cash`; product branch touches no account |
| NAV | `computeNav` → `lotNavLines` values inventory at `lot.valueCents`; donation lowers NAV by the donated lot value; `environmentalQualityBreakdown` neutralises donated standing (standingCents unchanged for levels above 50) |
| Settlement | `scoreFarmRun` reads `computeNav`/`forcedLiquidationBreakdown`; no receivable exists for a gift |
| Sale-ticket boundary | `buildSettlementTicket` is imported for `trade_with_neighbour` and `deliver_to_coop`, never called in the `donate` handler |
| Invariants | `assertCommunity` / `assertReputation` / `assertFoodBankIntake` do not require a cash leg; `assertStateInvariants` runs on every tick |
| Observability | `donate` returns `receiptLine: DONATION_RECEIPT_LINE` ("The donated lot is retired once and no cash is paid.") and `standingGain` |

## Evidence matrix

| Claim | Class |
|---|---|
| Product donation posts zero ledger entries | source-verified |
| Cash donation debits `charity`, credits `cash`, balanced | source-verified |
| No receivable or other-income account is touched | source-verified |
| Donated standing does not move `standingCents` in either NAV basis | source-verified |
| `buildSettlementTicket` is never invoked by `donate` | source-verified |
| A donation cannot be replayed as a sale | source-verified (inventory reduced; replay guard) |
| Runtime NAV before/after | not re-probed |

## Findings

No new high-severity finding. Readout drift is covered in FB-L6 and
receipt-gain drift in FB-L5.
