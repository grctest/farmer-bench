# Stage 6 — Payroll analogue: receipt, payment and settlement

Scope: `buildSettlementTicket` as authoritative receipt/payment, 3¢/bu handling, once-only ledger posting, NAV and replay protection.

## Evidence matrix

| Item | Evidence (source-verified) |
|---|---|
| Public tool / action / schema | `settle_elevator` (logistics, `M/A/E`, generated closed schema admits `lotId`/`lot_id`, `quantityBu`, `inspect`, `priceCentsPerBu`, `discountCents`, `dryingCents`; `ticketId`/`dest` are read by the handler but not in the exported schema — see `EB-10`). `get_elevator_matrix` (`*` previews ticket lines). `quote_elevator_inspection` (`*`). |
| Registration / availability | `logisticsToolEntries` (`logistics.ts:491-611,933-1496`); one registration; no placeholder flag. |
| Handler | `settle_elevator` computes grade/shrink/dockage/freight/queue from state, calls `sellSpotLot` (`logistics.ts:1306-1317`), posts dockage (`:1322-1341`) and queue-idle (`:1344-1363`) ledger entries, records buyer sale (`:1342`), then builds `elevatorSettlementWithReputation` (`:1378-1381`) and returns `settlementTicket`/`ticketLines` in `data` (`:1489-1491`). |
| Engine mutation | `sellSpotLot` consumes the lot and posts `cash`/`crop_sales` (`markets.ts:654-777`); `applyHaulWorkOrder` charges 3¢/bu (`ELEVATOR_HANDLING_CENTS_PER_BU` local at `crop-haul.ts:13,39-40`) to `storage`/`cash` and increments `state.elevator.tickets` (`:102-104`). |
| Scheduler / Night caller | Handling fee posts when the haul work order completes in `runScheduler` → `applyCropWorkOrderCompletion` (`crop-completion.ts:1453`); Night finance settles cash/obligations (`finance.md`). |
| Persisted state + invariants | `state.ledger`, `state.finance.cashCents`, `state.inventory`, `state.elevator.tickets`, `state.reputation`; `assertLedgerBalanced` (`ledger.ts`), `assertStateInvariants` (`invariants.ts:89`). |
| Observation / alert | `observe-views.ts:859-892` contract slice hardcodes `settlementReceiptsCents:0` (no persisted receipts surfaced); ticket lines are only in the invoking tool result. |
| Ledger / NAV settlement | Cash from `sellSpotLot` (`markets.ts:754-759`); dockage `cash credit`/`marketing debit`; queue `marketing debit`/`cash credit`. `scoreFarmRun` sums cash (`scoring.ts:508`), inventory (`:452-460`) and receivables (`:488`). |
| Exact source symbols | `elevator.ts#buildSettlementTicket` (755), `#elevatorSettlementWithReputation` (1032), `#settlementCashReconciliation` (958 — **no callers**), `#elevatorSettlementCents` (264 — no production callers); `logistics.ts#ELEVATOR_HANDLING_CENTS_PER_BU` (89 — **no callers**, live fee is `crop-haul.ts:13`); `crop-haul.ts#applyHaulWorkOrder` (24); `ledger.ts#postLedgerEntry` (132). |
| Evidence class | source-verified; no runtime probe. Historical `agent-sales-readiness-v2/30...` F-02/F-03 are now resolved in source; F-01/F-06 persist (this audit's `EB-02`, `EB-09`). |

## Full trace

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → dispatcher validation/normalization/idempotency (`dispatcher.ts:798-869,1169,1387`) → `settle_elevator` handler → engine mutations (`elevatorScaleShrink`, `elevatorDryingFeeCents`, `settledLotPriceCents`, `inspectionDefectReveal`, `sellSpotLot`) → `postLedgerEntry` posts once per sale → scheduler previously posted handling on haul completion → Night finance settles → observation returns ticket lines but no persisted receipt → `scoreFarmRun` reads cash/inventory/receivables → `assertStateInvariants` checks ledger balance and lot consistency.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `settle_elevator` and preview tools are registered and visible. |
| Reachable | Pass | Requires a hauled lot (`NOT_AT_ELEVATOR` with recovery hint). |
| Executed | Pass | Cash and ledger mutate synchronously on the lot path. |
| Effective | Pass | Handling (3¢/bu), shrink, drying, dockage, grade and standing reach cash. |
| Observable + recoverable | **Partial** | Ticket is returned in `data` only; no persisted receipt or reconciliation readout (`EB-02`, `EB-06`). |
| Settled + durable | **Fail (partial)** | `buildSettlementTicket` is not authoritative: `settlementCashReconciliation` has no caller, no ticket ID is persisted, and no `ALREADY_SETTLED` guard exists (`EB-02`). The 3¢ constant is duplicated/dead in `logistics.ts` (`EB-09`). |
| Repeatable + economical | Pass (source) | Repeated settlement consumes bushels; caller price/basis/premium are ignored and echoed. No replay guard beyond lot consumption. |

Stage verdict: **Partially functional** — finds `EB-02` (High), `EB-09` (Low), `EB-10` (Low).
