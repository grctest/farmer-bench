# Gate 9 - Settled and durable

Prompt `09-honey-bees` | Evidence: **source-verified** | Runtime: **not probed**

Pollination fees, honey sales, feed/treatment, disposal, liabilities and NAV must post once and
survive snapshots, replay and year rollover.

## Trace tuple

- **Tool/action and schema**: `manage_bees` (`establish`, `feed`, `treat`, `requeen`, `split`,
  `water`, `place`, `reposition`, `stand_upkeep`, `clean_storage`, `harvest`,
  `accept_contract`, `cancel_contract`, `sell_hive`, `dispose_colony`); `sell_product`;
  `clear_honey_residue`.
- **Registration and availability predicate**: as in Gate 1.
- **Handler**: the apiary handlers; settlement legs are in `bees.ts#createApiarySystem`.
- **Engine mutation**: ledger postings listed below.
- **Scheduler/Night caller**: apiary slot posts feed consumption, pollination settlements,
  deposit refunds and winter-loss write-offs.
- **Persisted state**: `state.ledger`, `state.finance.cashCents`, contracts, apiary, inventory.
- **Observation/alert**: sale codes and apiary readouts.
- **Recovery action**: cancel contract (refund), dispose/sell hive, clear residue.
- **Buyer/disposal gate**: Gate 8.
- **Ledger/NAV settlement**: `src/farmbench/engine/ledger.ts#postLedgerEntry`,
  `#postOnceKeyedLedgerEntry`, `#accountBalanceCents`; `scoring.ts#scoreFarmRun`,
  `#computeNav`, `#forcedLiquidationNav`.
- **Exact source symbols**: `apiary-booking-fee.ts#pollinationDepositOnceKey`,
  `#pollinationDepositRefundOnceKey`, `#pollinationSettlementOnceKey`,
  `#pollinationDepositPostedCents`; `state/invariants-livestock.ts#assertApiaryContracts`;
  `livestock-value.ts#livestockSaleBookValueEntries`.
- **Evidence class**: source-verified.

## Posting inventory

| Event | Debit | Credit |
|---|---|---|
| Establish | `apiary` 25,000 | `cash` |
| Feed (syrup lot -> reserve) | `apiary` (lot value) | `inventory` |
| Winter reserve consumed | `feed` | `apiary` |
| Treat | `chemical` | `inventory` |
| Forced treatment condemnation | `losses` | `inventory` |
| Requeen / split | `veterinary` | `inventory` |
| Water haul | `utilities` | `cash` |
| Place / reposition | `professional_fees` | `cash` |
| Stand upkeep | `repairs` | `cash` |
| Clean storage | `storage` | `cash` |
| Chore overtime | `professional_fees` | `cash` |
| Harvest honey | `inventory` (lot value) + `labor` | `livestock_sales` + `cash` |
| Honey sale | `cash` (proceeds) | `inventory` (book), margin to `livestock_sales` or loss to `losses` |
| Hive sale | `cash` | `apiary` |
| Dispose / winter loss | `losses` | `apiary` |
| Contract deposit received | `cash` | `custom_work` |
| Contract settlement `rent-out` | `cash` | `custom_work` |
| Contract settlement `rent-in` | `contractor_expense` | `cash` |
| Deposit refund | `custom_work` | `cash` |

## Once-only and replay

- Deposit: `apiary:pollination-booking-deposit:<offerKey>`.
- Refund: `apiary:pollination-booking-refund:<offerKey>`.
- Settlement: `apiary:pollination-settlement:<offerKey>:<yearIndex>` (direction-independent).
- Water haul: `colony-water-haul:<year>:<day>:<colony>:<actionId|default>`.
- Chore overtime: `apiary-chore-overtime:<colony>:<phaseKey>`.
- Refused-lot disposal: `refused-lot-disposal:<lotId>`.
- Harvest: once per apiary day; contract settles once by `status` transition plus the
  settlement once key; winter loss once per colony-year by `winterLossAppliedYearIndex`.
- `assertApiaryContracts` recomputes a settled contract's `settlementCents` from its persisted
  `settlementKind`/`feeFactor` and `POLLINATION_BOOKING_FEE_SHARE`; `assertLedgerBalanced`
  guards every posting; canonical state hashing keeps replay bit-identical.

## Findings against this gate

1. **No deposit-vs-settlement reconciliation (Medium).** A delivered contract can settle for
   less than the booking deposit already received (low coverage/forage/risk), but
   `nightPayable = max(0, settlement - deposit)` never claws back the difference and
   `assertApiaryContracts` never compares the posted deposit with the settlement. The farm
   keeps the deposit as a floor. This matches the documented booking-fee floor but is not
   reconciled in the contract record.
2. **Ledger/NAV basis mismatch for the apiary account (Low).** Establish debits `apiary` by
   the full 25,000 while the colony's NAV value starts at 20,000 (80% health). Disposal and
   winter loss credit only `valueCents`, so the `apiary` account retains a residual that no
   colony backs; NAV reads `state.apiary[].valueCents`, not the account, so the residual is an
   accounting artifact rather than minted NAV.
3. **`disposeColony` recomputes cash from the ledger though it posts no cash leg (Low,
   prior BE-02).** Harmless today (cash is unchanged) but implies a cash movement.
4. Honey harvest and later sale do not double-count income: harvest credits `livestock_sales`
   for the lot value, and the sale books only `proceeds - bookValue` as margin (or `losses`).
   Verified against `livestock-value.ts#livestockSaleBookValueEntries`.

Result: **PASS with caveats** - every settlement leg is balanced and once-keyed or status-guarded,
and survives snapshots and year rollover; the deposit floor is unreconciled and the apiary
ledger carries a residue basis not read by NAV.
