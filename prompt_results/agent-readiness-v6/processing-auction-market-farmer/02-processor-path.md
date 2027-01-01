# Stage 2 — Processor path

**Stage verdict: Partially functional.** Both processor handlers reach live capacity helpers and settle receivables at Night, but `send_to_processing` does not reserve or validate a future `pickupDay` against booked capacity and records the booking against the current day. See PA-01.

## Endpoints

| Tool / action | Registration | Phase | Predicate | Handler |
|---|---|---|---|---|
| `send_to_processing` | `marketsToolEntries` (`src/farmbench/tools/registry/markets.ts:1880`, order 66) | `M/A/E` | livestock gate: `LIVESTOCK_ONLY_TOOLS` set in `registry.ts:1085`, so requires `hasDomain(state,'livestock')` | inline handler at `markets.ts:1888` |
| `manage_livestock action=processor_delivery` | `livestockToolEntries` (`src/farmbench/tools/livestock/livestock.ts:131`) | `M/A/E` | `available: livestock.length > 0`, `prerequisite: 'livestock'` | `manageLivestockDepth` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:513`) |

Schema parity: `send_to_processing` exposes `species`, `headCount`/`head`/`head_count` (alias-normalised `head → headCount` in `TOOL_ARG_ALIASES`, `registry-types.ts:306`), `herdId`/`herd_id`, `pickupDay`/`pickup_day`, `pickupYearIndex`/`pickup_year_index` (added by `PROCESSOR_PICKUP_HANDLER_ARG_KEYS`, `input-schema-fallbacks.ts:311`), `transport`/`transportCondition`. `processor_delivery` exposes the same head aliases plus `transportCondition`. Evidence: **source-verified**.

## send_to_processing trace

1. `invokeTool` → `normalizeToolArgKeys` → `validateToolArgs` against the closed fallback schema (`fallbackInputSchema`, `registry.ts:438`; keys from `TOOL_ARG_KEYS_BY_NAME`, `input-schema-fallbacks.ts:343`). Evidence: **source-verified**.
2. Handler reads `species`, optional `herdId` (rejects `UNKNOWN_HERD`, `VALIDATION_ERROR` on species mismatch, `INSUFFICIENT_INVENTORY` when short), else picks the first herd of matching species with enough head (`markets.ts:1947`–`1998`).
3. `pickupDay` validation (`markets.ts:1908`–`1945`): default `state.clock.day + lag` where `lag = max(1, round(14 / standing.termsMultiplier))`; accepts 1–730 (or 1–365 with `pickupYearIndex`), requires `requestedPickupDay >= state.clock.day` and `<= 730`.
4. `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:494`) with ordinal `yearIndex*365+day`, tick clock. Refusals return before head removal. Evidence: **source-verified**.
5. Feedlot readiness (`cullClassForHerd`) → `NOT_READY` before pricing.
6. Capacity: `processorCapacityForState` (`livestock-processing.ts:190`) → `dailyCapacityHead`; `usedToday`; one `processorDeliverySlots` entry (`livestock-processing.ts:847`) with `day: state.clock.day`, `readyDay: requestedPickupDay`, capacity `dailyCapacityHead - usedToday`; requires `slot.slotDay === requestedPickupDay` else `NO_DELIVERY_SLOT` (`markets.ts:2046`–`2079`).
   - **Defect:** `processorDeliverySlots` only compares against `accepted` entries created inside this single call, so existing scheduled processing head on `requestedPickupDay` is invisible. No future-day ledger exists.
7. Weight/grade: unweighed meat species (`swine|feedlot|broiler`) reject with `VALIDATION_ERROR` and enabling tool `manage_herd_work action:run_weigh_session`; carcass grade is state-derived (`beefCarcassGradeForHerd`, `swineCarcassGradeForHerd`, `sheepCarcassGradeForHerd`, `meatChickenGrade`, `calfCullGrade`). Caller `grade`/`avgWeightKg`/weight/capacity args echoed in `ignoredArgs`.
8. Pricing: `meatProductId` (`graded-carcass`/`pork`/`meat-chicken`) uses `livestockProductLotAmounts` with `dressingShareFor` (`MEAT_DRESSING_SHARE`); `layer` uses `priceFor('spent-hens')`; `sheep` 20,000c × grade; beef/dairy culls use `cullQuoteForHerd`. `processorStanding.priceMultiplier` and `processorTransportSettlement` apply, then `applyLateSaleDiscountCents` (5% `PROCESSOR_LATE_SALE_DISCOUNT_SHARE`), then `resolveCertificationSale` premium. Transport hours fixed at `TRANSPORT_HOURS_TO_PROCESSOR = 4`.
9. `processorDeliveryAcceptance` (`livestock-processing.ts:1006`) checks weight bounds (`processorWeightBounds`), welfare floor (`DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD = 50`), clinical sickness, quarantine, withdrawal, past-slot, and capacity; here `requestedHead`/`bookedHead`/`dailyCapacityHead` are passed with **today's** booked head.
10. Mutation: `removeHeadAndValue`; appends a `processing` herd movement; posts `livestockSaleBookValueEntries(..., proceedsCents: fullCertifiedPayoutCents, proceedsAccountId: 'receivables')`; appends a scheduled item `PROC-<year>-<day>-<n>` with `dueDay`/`dueYearIndex` from `slot.slotDay`, `quantity: headCount`, `unit: 'head'`, `amountCents: certifiedPayoutCents`, optional `missedPickupCents`.
11. **Capacity persistence defect:** the state write always adds `headCount` to `processorDeliveryUsage[<currentYear>-<currentDay>]` and to `withProcessorSlotBooking(..., state.clock.yearIndex, state.clock.day, headCount)` — even when `slot.slotDay` is in the future (`markets.ts:2436`–`2452`). A future booking therefore consumes today's capacity and never reserves the pickup day.
12. Night: `createMarketSystem` calls `settleDueProcessing(next, clock)` inside `if (clock.phase === 'night')` (`market-system.ts:571`; definition `market-system.ts:1150`). It settles any `kind: 'processing'` row with `(dueYearIndex ?? yearIndex)*365 + dueDay <= now`, posts once-keyed `PROCESSING-PAYMENT:<id>` into cash, writes off `missedPickupCents` once (`PROCESSING-MISSED-PICKUP:<id>:<missCount>`), and removes the row.

## processor_delivery trace

`manageLivestockDepth` (`registry-livestock-depth.ts:513`): integer `headCount`/`head` validation, `INSUFFICIENT_INVENTORY`, `livestockSaleGate`, `lotFoodSafetyBlock`, `livestockResidueTest`, welfare floor, baseline weight bounds and state-derived grade, `processorCapacityForState` + `processorBookedHead` for today, `processorDeliverySlots` with `dailyCapacityHead - max(used, deliveryBookedHead)`, `NO_DELIVERY_SLOT` on overflow, `processorTransportSettlement`, pricing with `gradeMultiplier` and welfare/transport multipliers, `removeHeadAndValue`, receivable booking, scheduled item.

- `deliveredToday = slot.slotDay === state.clock.day ? headCount : 0`; usage and slot ledger are written only for same-day delivery, so this handler does not corrupt today's ledger for future pickups. It shares today's `processorSlotLedger`/`processorDeliveryUsage` with `send_to_processing`.
- Divergence from `send_to_processing`: no processor standing multiplier, no certification premium, and no `pickupDay`/`pickupYearIndex` argument (always earliest today). `lat.md` documents that the doors retain distinct settlement bases and pickup terms. Evidence: **source-verified**.
- `NO_DELIVERY_SLOT` returns the unmodified state (no head removed, no ledger post). Evidence: **source-verified**.

## Stage gates

- Exposed: yes — one registration each; closed schema admits every read argument and alias.
- Reachable: yes — requires livestock ownership; `M/A/E`; slot capacity derived from herd scale (`processorDailyCapacity`, at least the largest herd, capped at `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500`).
- Executed: yes — validation, gate, mutation, receivable booking, Night settlement wired.
- Effective: partially — pricing/grades are state-derived and fail closed; capacity is enforced for today only and future pickup reservations are dropped (PA-01).
- Observable/recoverable: `NO_DELIVERY_SLOT` discloses `dailyCapacityHead`, `usedToday`, plan; `get_processor_queue` shows today's queue; enabling tool guidance present. Future-day capacity not disclosed.
- Settled/durable: receivable posts once at send, cash collected once at Night, scheduled row removed; cross-year `dueYearIndex` supported.

## Post-remediation (2026-12-31)

PA-01 is implemented and verified. `send_to_processing` derives the pickup-day
`(yearIndex, day)`, reads `processorBookedHead` for that day, and persists
`withProcessorSlotBooking` (and `processorDeliveryUsage`) against the pickup
day; a future booking no longer consumes today's capacity.
`process_livestock`/`sell_product channel=processor` pickups now reserve the
same slot ledger (PA-02). Regression coverage: see
`tests/unit/agent-readiness-v6-processing-auction-farmer.test.ts`.
