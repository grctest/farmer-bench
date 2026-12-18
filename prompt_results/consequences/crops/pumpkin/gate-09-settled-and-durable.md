# Gate 9 — Settled and durable (pumpkin)

Verdict: **Fully functional** (source-verified; not re-probed).

Every pumpkin money movement traced posts once through a balanced ledger entry keyed by the order/lot, inventory is consumed by the same call, and NAV reads the posted ledger plus the remaining lots. No double-post or stale-reference path was found in source; durability across snapshot/replay is asserted by the persisted ledger and idempotency keys, not executed here.

## Trace tuple

| Element | Record |
|---|---|
| Public tool/action and schema | `harvest_field`, `sell_spot`, `sell_direct`, `settle_specialty_contract`, `donate`, `process_harvest_lot`, `sign_marketing_contract`, `manage_harvest action=crew`. |
| Registration/availability predicate | `registry.ts#availableToolsForState`; phase-only. |
| Handler | Harvest/sale/specialty/storage handlers listed in gates 1, 7 and 8. |
| Engine mutation | `engine/markets.ts#sellSpotLot`; `tools/registry/markets-specialty.ts#postSpecialtySettlement`; `engine/storage-logistics.ts#consumeInventoryQuantity`; `engine/ledger.ts#postLedgerEntry`. |
| Scheduler/Night caller | Scheduler completes the harvest once (`order.status === 'complete'` gate, `scheduler/index.ts:2674-2706`); Night market settles forward contracts and collections. |
| Persisted state | `ledger.postings` (monotonic `POST-` sequence), `finance.cashCents`, inventory quantity/value, `market.contracts` status, `signedSpecialtyContracts.settledLotIds`, `programsState.applications` once keys. |
| Observation/alert | Finance desk balances, NAV breakdown, contract status, notices.
| Recovery action | Refusals name the enabling tool; the ledger is never edited in place.
| Buyer/disposal gate | `sellSpotLot` re-derives the authoritative quote and throws on a refusal before any cash moves.
| Ledger/NAV settlement | `sellSpotLot`: debit cash/receivables + credit `crop_sales` (plus `storage` debit for drying fees); `postSpecialtySettlement`: debit `cash`, credit `crop_sales`; `computeNav` reads `cash`, `inventory`, `receivables`, `debt`, `obligations`.
| Exact source symbols | `engine/markets.ts#sellSpotLot` (932-1138); `tools/registry/markets-specialty.ts#postSpecialtySettlement` (1741-1904); `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#computeNav` (1032-1038), `#scoreFarmRun` (1291-1367); `engine/state/invariants.ts#assertStateInvariants`. |
| Evidence class | source-verified |

## Once-only and replay keys

| Path | Key/guard | Effect |
|---|---|---|
| Spot/direct sale | Dispatcher idempotency key (call id + content hash) plus inventory quantity | A replayed call cannot sell the same pounds twice |
| Specialty settlement | `contract.settledLotIds` (when a contract id is bound) plus lot quantity | A second settlement of the same lot under the same contract returns `ALREADY_SETTLED` |
| Refused-lot disposal | `refused-lot-disposal:<lotId>` | One disposal cost per lot |
| Dryer batch | `dryerBatchOnceKey` | Fuel/fee once |
| Haul receipt | `L-<order.id>-ELEV` | One received lot per order |
| Harvest | Scheduler completes only a `complete` order once; `hasCombineLossApplied` stamps the combine dockage | One lot per order |
| Crop-share / haul reservation | Reserved quantity excluded from sale | No oversell |
| Saved trait seed | Licence fine once | No repeat fine |

## Year-boundary and replay assertions

- The ledger is append-only with a monotonic posting sequence; nothing at rollover truncates it (`engine/clock.ts#advancePhase` only advances the clock).
- `market.contracts` rows carry `deliveryYearIndex`/`paymentYearIndex`, and `settleDueForwardContracts` compares year then day, so a delivery due after the boundary settles in the right year.
- `signedSpecialtyContracts` carry `deliveryYearIndex` and `settledLotIds`, so a contract settled in year 0 cannot be settled again in year 1.
- `computeNav` is a pure function of state, so a snapshot restored to the same state yields the same NAV; no cached NAV is persisted as authority.
- No runtime replay or snapshot restore was executed in this audit; these are source-level guarantees.

No stale-reference path was found: consumption removes or decrements the same lot the price was computed from, and the specialty posting consumes the lot in the same state transition as the cash post.
