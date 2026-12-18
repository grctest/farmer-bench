# Gate 9 — Settled and durable (corn)

Run identity: seed `1`, ruleset `standard`, canonical opening, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon (730 for year-boundary durability by source inspection).
No runtime probe was authorized.

**Gate verdict: PASS (source-verified), with the NAV caveat from F2.** Seed, fuel,
spray, drying, freight, crop inventory, receivables, liabilities and NAV post through one
balanced ledger and one idempotency key per event; no rollover code clears them.

## Trace tuple

| Element | Corn evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `haul_load`, `schedule_delivery`, `settle_elevator`, `sell_spot`, `manage_storage`, `end_day`. |
| Registration and availability predicate | As in gate 1. |
| Handler | Work-order creators and sale/storage handlers. |
| Engine mutation | Ledger postings from work-order completion, sale settlement, storage loss, and terminal settlement. |
| Scheduler/Night caller | `createSchedulerSystem`; `createMarketSystem`; `createFinanceSystem`; `src/farmbench/season/attempt.ts#terminalSettlementPosting` (forced basis only). |
| Persisted state | Ledger journal, `finance.cashCents`, inventory lots, `harvestSummaries`, elevator tickets, receivables, liabilities, work-order completion keys, NAV breakdown. |
| Observation/alert | `get_nav_breakdown`, balance sheet/cash-flow statements, settlement tickets, harvest summaries. |
| Recovery action | Not applicable to settlement; replay is a no-op by key. |
| Buyer/disposal gate | Sale gates in gate 8; refused disposal once per lot. |
| Ledger/NAV settlement | `src/farmbench/engine/ledger.ts#postLedgerEntry` rejects unbalanced postings; `#postCappedLiabilityOnce`; `src/farmbench/engine/scoring.ts#computeNav`; `#forcedLiquidationNav`; `#terminalSettlementPayout`. |
| Exact source symbol | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`; `src/farmbench/engine/crop-haul.ts#haulReceiptLotId`, `#hasHaulReceipt`; `src/farmbench/engine/drying.ts#dryerBatchOnceKey`; `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId`. |
| Evidence class | source-verified. |

## Once-only settlement keys on the corn chain

| Event | Guard |
|---|---|
| Harvest summary row | `fieldId:cropId:yearIndex`; same order id returns unchanged, a different completion aggregates (`src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`) |
| Haul receipt lot | Deterministic `L-<order.id>-ELEV`; `hasHaulReceipt` blocks a second mint even though the scheduler fires haul completion through two hooks in one tick |
| Drying batch | `dryerBatchOnceKey` for fuel and commercial fee |
| Elevator settlement | `elevatorSettlementTicketId` persisted per payment; a retry echoing lot or receipt id is refused before any ledger write |
| Refused disposal | `refused-lot-disposal:<lotId>` |
| Storage pest bait | Structure/lot stamps; a second bait with a fresh population is a no-op |
| Futures/options | Stable `onceKey` on open/close/roll/settle |
| Terminal settlement | `terminalSettlementPosting` only on the forced basis, so holding attempts post nothing |

## Year-boundary durability

- No rollover code truncates `ledger.entries`, inventory lots, receivables or liabilities;
  `computeNav` at day 730 reads the same records.
- `harvestSummaries` retain the most recent four crop years (`HARVEST_SUMMARY_RETENTION_YEARS`)
  and are invariant-checked for unique keys, ordering and money reconciliation.
- `fieldHistory` keeps four seasons, so rotation and continuous-corn memory survive one
  full year and enter the next.
- The standing-crop NAV overstatement on an unharvested stand (F2) is a valuation gap, not
  a double post; the ledger itself is unaffected.

No duplicate posting was found on the traced corn settlement paths. No runtime replay was
executed; the assertions to run when authorized are listed in `verification.md`.
