# Stage 2 — What it actually does versus what it only records

**Audit record.** Seed `audit-hauling-2026` · ruleset `standard` · opening `buildStartingState` (F-001 40 acres, one 25t grain truck in the fleet) · horizon 365 days / 1,460 ticks. Runtime not re-probed.

**Stage verdict: Partially functional.** The documented recorded-only behaviour is honoured, but the immediate branch persists no durable record of what it recorded.

## Evidence matrix

| # | Claim | Evidence class | Exact source | Verdict |
|---|---|---|---|---|
| 2.1 | A future `hauling` booking persists `effectKind: 'recorded_only'` | source-verified | `hire-contractor.ts#hireContractorToolEntry` (628, 651, 674–678); `RECORDED_ONLY_CONTRACTOR_SERVICES` (62–72) |
| 2.2 | Night settlement applies no field effect to a recorded-only booking | source-verified | `src/farmbench/engine/coop-system.ts#contractorBookingFieldEffect` (982–1000) returns `state` before any field branch |
| 2.3 | Night settlement posts only the locked cost and standing | source-verified | `coop-system.ts#settleDueContractorBookings` (1393–1454): ledger at 1414–1426, `adjustReputation(+2)` at 1427–1454, item removed 1435–1437 |
| 2.4 | The immediate `hauling` branch moves no bin stock, inventory, receivables or field state | source-verified | `hire-contractor.ts` (801–845 lot/bushel validation; 861–1210 effect branches have no `haul` arm; `next` stays `state`; 1211–1276 posts ledger, appends a completed order, adjusts standing) | Pass |
| 2.5 | No hidden caller turns a haul booking into grain movement | source-verified | `contractorBookingFieldEffect` (982–1000); `applyHaulWorkOrder` is only called for orders carrying `effectData.kind === 'haul_grain'` (`crop-operations.ts:1615-1617`, `crop-completion.ts:1799-1801`); the scheduler only dispatches non-terminal orders, and the immediate order is inserted already `complete` with no `effectData` | Pass |
| 2.6 | The agent is told the next enabling tool is the real delivery path | source-verified | `hire-contractor.ts` (694–699, 1288–1294) `nextEnablingTool`; `contractor-capacity.ts#CONTRACTOR_SERVICE_ENABLING_TOOL.hauling = 'haul_load'` (58–70); settlement notice text (1410–1413, 1446) |
| 2.7 | The immediate hire persists a durable record of the recorded lot, bushels, destination or crew-days | source-verified | `hire-contractor.ts` (1211–1316): only a ledger posting and a completed work order with `machineId: null`, no `effectData`, no lot/bushel/crew-day field; `src/farmbench/engine/workforce.ts#recordedOnlyContractorBookingsForState` (1326–1344) reads only `scheduled` bookings | **Fail** (HL-M6) |
| 2.8 | The description warns that the service is recorded-only and moves no grain | source-verified | `hire-contractor.ts:208` ("`baling`, `hauling` and `trucking` are recorded-only: they book crew-days, debit one locked cost ... and move no grain") | Pass (the "book crew-days" claim is only true for future bookings, see HL-H1) |
| 2.9 | The hire does not charge 700–1,750c/acre while implying grain was delivered | source-verified | Response carries `recordedOnly: true` and `nextEnablingTool`; observation booking carries `recordedOnly` and `nextEnablingTool` (`observe-views.ts:5445-5453`) | Pass on disclosure; the lot/bushel echo is still misleading in isolation (HL-L5) |

## Full trace

| Layer | Detail |
|---|---|
| Public tool/action and schema | `hire_contractor` with `service: 'hauling'` plus `field_id`. Immediate form: optional `lot_id`, `bushels`, `dest`; future form: `start_day`, `end_day`, `book_only`, `boundary_id`, `grade`, `rateCentsPerAcre`, `cancellation_pct`. |
| Registration and availability predicate | As stage 1. Phase `M/A/E`; hidden when external labour is disabled. |
| Handler | `hireContractorToolEntry` immediate branch (714–1316) or booking branch (379–713). |
| Engine mutation | Immediate: `postLedgerEntry` (`contractor_expense` debit / `cash` credit), `state.workOrders` append, `adjustReputation(contractor, +2)`. Future: `state.scheduled` append only; at Night `postLedgerEntry` plus `adjustReputation(+2)`. No field, bin, inventory or receivable mutation for hauling. |
| Scheduler/Night caller | `settleDueContractorBookings` is called from `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (550–555), which runs in the `labor` system on Night ticks (`createLaborSystem`, `systems.ts:193-195`). |
| Persisted state and invariants | Future: `ScheduledItemState {kind:'contractor_booking', productId:'hauling', supplierId: fieldId, quantity: crewDays, amountCents: lockedCost, effectKind:'recorded_only', acres, weekIndex, ratePerAcreCents, contractorSpec}` validated by `assertScheduledItems` (`invariants-extra.ts:753-775`). Immediate: ledger posting + `WorkOrderState` only. |
| Observation/alert | `contractor.bookings[]` publishes future bookings with `recordedOnly`, `nextEnablingTool`, `lockedCostCents`; immediate hires are not listed anywhere. |
| Ledger/NAV settlement | `contractor_expense` expense, cash credit; pending booking counted as an obligation by `scoring.ts#outstandingObligationsCents` (1554–1585). |
| Exact source symbols | `hireContractorToolEntry`, `RECORDED_ONLY_CONTRACTOR_SERVICES`, `contractorBookingFieldEffect`, `settleDueContractorBookings`, `recordedOnlyContractorBookingsForState`, `applyHaulWorkOrder`. |
| Evidence class | source-verified. |

## Detail

For the future-window booking the recorded-only contract is honest and complete: the marker is persisted on the scheduled item at hire time, the settlement path branches on it before touching any field, and the only consequences are the expense, cash and +2 standing. `applyHaulWorkOrder` (the only engine function that moves grain into elevator storage) is unreachable from a booking because it requires `effectData.kind === 'haul_grain'`, which no booking ever creates.

The immediate branch is weaker. It validates a real lot and bushel count, posts the full-field cost, appends an inert completed `haul` order and returns `recordedLotId`/`recordedBushels`/`dest`/`distanceKmBasis` in the *response only*. Nothing of that is persisted, so a later reader (or the agent on the next turn) cannot tell which lot or how many bushels were "recorded", and `recordedOnlyContractorBookingsForState` cannot disclose it. It also never appends a capacity drawdown, which is the root of HL-H1.

## Findings raised

- HL-H1 (High) — crew-day drawdown is not durable (immediate branch). See [findings-and-fixes.md](findings-and-fixes.md#hl-h1).
- HL-M6 (Medium) — immediate recorded-only hire persists no record of the recorded lot, bushels or crew-days. See [findings-and-fixes.md](findings-and-fixes.md#hl-m6).
- HL-L5 (Low) — the immediate haul requires and echoes a lot/bushels it neither reserves nor consumes. See [findings-and-fixes.md](findings-and-fixes.md#hl-l5).
