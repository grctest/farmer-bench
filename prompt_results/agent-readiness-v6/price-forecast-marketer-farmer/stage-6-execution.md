# Stage 6 — Execution

Goal: actually sell — spot, forward contract, elevator delivery chain and direct channels — and verify graded-lot quotes, caller-price rejection, delivery bookings/windows, receivables, collections, missed-window standing/penalties and once-only settlement.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `sell_spot` (22), `sign_marketing_contract` (order in `marketsToolEntries`), `sell_direct` (in `market-channels.ts`), `schedule_delivery`, `haul_load`, `settle_elevator` are single registry entries. `source-verified`. |
| Reachable | pass | all are `phase:'M/A/E'` with no `prerequisite` or `available`; the flow is: `sell_spot` directly, or `schedule_delivery` → `haul_load` (work order) → `settle_elevator`. A lot must exist and be `unit:'bu'` for the elevator path. `source-verified`. |
| Executed | pass (source path) | every quote comes from `spotQuoteForLot`/`settledLotPriceCents` and `sellSpotLot`; settlement posts balanced ledger entries and consumes inventory; Night callbacks run `settleDueForwardContracts`, `applyDeliveryWindowMisses`, `settleDueProcessing`, `settleLimitOrdersNight`. `source-verified`. |
| Effective | pass | caller prices are ignored (echoed in `ignoredArgs`); grade/buyer standing/moisture/drying/queue/shrink are applied from state; delivery bookings reserve capacity (SLOT_FULL); `settle_elevator` requires the lot to be at the elevator. `source-verified`. |
| Observable / recoverable | pass | `sell_spot` returns per-line gross/drying/friction/queue/net plus ranked destinations; `settle_elevator` returns ticket and `ignoredArgs`; `namedDeadlines` surfaces contract delivery dates; rejection codes (`NON_BUSHEL_LOT`, `SALE_REQUIRES_LIEN_RELEASE`, `ELEVATOR_REJECTED`, `NOT_AT_ELEVATOR`, `DELIVERY_REQUIRED`, `SLOT_FULL`, `ALREADY_SETTLED`, `OUT_OF_HOURS`, `BUYER_BLACKLISTED`) name the next tool. `source-verified`. |
| Settled / durable | pass | `settle_elevator` replay key (`elevatorSettlementTicketId`) is persisted on `state.elevator.settlements` and checked before any ledger write; `sell_spot` mutates `state.inventory` + ledger once; `applyDeliveryWindowMisses` dedupes per missed booking id and removes the row; `settleDueForwardContracts` only settles contracts whose delivery slot/time is due and sets `status` so a replay cannot post twice. `source-verified`. |
| Repeatable / economical | partial | the loop is repeatable; actual profitability is not measured (no probe). Information effect is capped at 1% on `sell_spot`. `source-verified` mechanics / economics unverified. |

## Trace

### `sell_spot` (domain `markets`, phase `E`)

| Field | Detail |
|---|---|
| Schema | Generated closed schema; admitted: `crop|cropId|crop_id` (required alternative), `lotId|lot_id`, `quantity|qty`, `signalRef`, `scheduleHaul|schedule_haul`, `truckId`, `enforceDelivery`, `deliveryDay`/`deliveryYearIndex`/`destination`/`dest`/`venue`/`buyer` (the last group is ignored/echoed). `acceptsDryRun:true`. |
| Handler | `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`. |
| Quote authority | `spotQuoteForLot(state, lot.id)` → `settledLotPriceCents` (grade, buyer standing, quality, `NO_CONTRACT`/`UNSELLABLE_CROP`/`CROP_QUALITY_REFUSED` refusal). The caller's `priceCents`/`price` marks are never authoritative: `sellSpotLot` ignores a caller price unless `priceIsStateDerived`, and a `sample` grade is always settled at the engine quote. The sale passes the state-derived quote. |
| Price advice | A fresh `signalRef` is resolved by `adviceSaleDecision`; a mismatched crop is `INVALID_SALE / ADVICE_SUBJECT_MISMATCH`; a stale/unknown one is rejected before cash; the accepted price multiplier is bounded by `ADVICE_SALE_PRICE_CAP_BPS` (100 bps). |
| Gates | `bushelOnlyCropBlock`, `bushelOnlyLotBlock`, `buyerStandingBlock` (elevator), `lienSaleGuard` (pledged lots → `SALE_REQUIRES_LIEN_RELEASE`), `gradedLotSettlementBlock`, `cropShareReservedQuantity`/`haulReservedQuantity` reservation checks. |
| Settlement | `sellSpotLot`: `grossRevenueCents = paidQuantity * settlementPrice`, `revenueCents = gross - dryingFee`, ledger entry `cash` debit (or `receivables` for deferred), `storage` debit for drying, `crop_sales` credit; decrements the lot. Then friction (`spotSaleFrictionCents`) and queue idle cost (`queueIdleCostCents`) are separate balanced postings. |
| Delivery effects | When `enforceDelivery` (delivery infrastructure present), a same-day booking is required; a missed window is detected with `deliveryWindowMissed`, standing is adjusted with `deliveryWindowStandingDelta`, and the result returns `deliveryWindowMissed`, `deliveryDaysLate`, `buyerStanding`, ranked destinations and `netRevenueCents`. |
| Observation | `namedDeadlines` surfaces the delivery booking; `get_observation` carries the saleable-lot quote via `buildSalesObservationSlices`; standing is visible via `get_market_standing`. |
| Evidence | `source-verified`. |

### `sign_marketing_contract` (domain `markets`, phase `M/A/E`)

| Field | Detail |
|---|---|
| Schema | Generated closed schema; admitted: `crop`, `buyer|buyerId`, `type` (`forward|deferred_pay|hta|basis|min_price`), `deliverySlot`, `deliveryDay`, `quantity|qty`, `basisCentsPerUnit`, `floorPriceCentsPerUnit|floor`, `maxMoisture|maxMoisturePct`, `capacityBu|capacity`, `paymentDay`, `signalRef`; **`price` and `priceCents` are rejected** (`VALIDATION_ERROR: prices are engine-set`). |
| Handler | `markets.ts#marketsToolEntries`. Validates the crop price profile, buyer channel covers the crop, slot supported, type; `signalRef` only for `basis` and not together with a caller basis; `adviceBasisLockDecision` bounds/validates the signal (stale/forged/wrong-crop rejected before any state change). |
| Engine | `signForwardContract` in `marketing-contracts.ts` clamps caller floor/basis into `FORWARD_TERM_BANDS`, writes the contract into `state.market.contracts`; `sign_marketing_contract` reports ignored args. |
| Night settlement | `settleDueForwardContracts` (called from `createMarketSystem` run) matches contracts whose `deliverySlot` equals the clock phase and whose delivery year/day is due. For each: buyer standing block; delivery price by contract type (forward fixed; deferred_pay; HTA floats spot unless priced; basis = spot + spread; min_price = max(floor, spot)); standing multiplier; iterates inventory lots matching crop/unit with available quantity and `lienSaleGuard`; skips pledged lots (seller shortfall); applies `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT`; books the buyback; sets `deliveredQuantity` (paid sum), `grossDeliveredQuantity`, `scaleShrinkQuantity`, `shortfallQuantity`, closes the contract status; deferred-pay creates a receivable collected later by `settleDueCollections` with a buyer-default haircut if the default marker is present (no current public writer of that marker → buyer nonpayment is unreachable, per lat.md). |
| Receivables / collections | `settleDueCollections` posts collection; `deferred_pay` payments settle on the payment day; `pending_payment` contract appears in `namedDeadlines` with `get_contract_settlement`. |
| Evidence | `source-verified`. |

### `schedule_delivery` → `haul_load` → `settle_elevator` (domain `logistics`)

| Field | Detail |
|---|---|
| `schedule_delivery` | `logistics.ts#logisticsToolEntries`: checks phase against `deliverySlotsForDest` (`OUT_OF_HOURS`); `deliveryDay` 1..365; `bushels > 0`; sums `bookedDeliveryBu + competitorQueueBuForDay + bushels` against `receivingCapacityBu`; over capacity → `SLOT_FULL` with a computed `nextAvailableDay`; creates a `scheduled` row with a non-recycling `DELIVERY-*` id; writes `withFarmSlotReservation`. |
| `haul_load` | Requires `field_id` (`UNKNOWN_FIELD`), a bushel lot (`VALIDATION_ERROR` otherwise), `bushels <= available`, and a same-day covering delivery booking (`DELIVERY_REQUIRED`); rejects crop-share/haul reservations; ranks destinations; creates an operation work order (`createOperationWorkOrder` kind `haul_grain`), consumes the matching delivery booking after success; machine/operator activation; freight posted on activation. Lot ends in buyer storage. |
| `settle_elevator` | State-derived replay key `elevatorSettlementTicketId({lotId, yearIndex, day, workOrderId})`; exact-match or echoed `ticketId` replay → `ALREADY_SETTLED` **before** the lot lookup; requires `lot.storageStructureId === 'elevator'` else `NOT_AT_ELEVATOR` with `haul_load`/`activate_work_order`; `assertLotSaleable` → `ELEVATOR_REJECTED`; `lienSaleStatusForLot`; `gradedLotSettlementBlock`; `lotSettlementGuard`; buyer standing; realized price comes from `destinationRealizedPriceCents` (market quote + buyer basis/premium), never caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` (only echoed in `ignoredArgs`); partial-lot settlement gets a `-Q<bu>-N<n>` distinguished key; queue/shaving prices from catalog; posts ledger once. `inspect=true` only surfaces seeded defect detail and can only downgrade. |
| Evidence | `source-verified`; PFM-12 notes that none of the three logistics tools accept `dry_run`. |

### `sell_direct` (domain `markets`, phase `M/A/E`)

| Field | Detail |
|---|---|
| Handler | `market-channels.ts` ~499: channel/crop lookup; `channelSaleUnit(channel, crop)` selects bu/lb/bunch; `directCapacityRemaining` day cap → rejection; `directSalePriceCents(premiumPct, standing, …)` prices a standing-scaled premium over the engine spot quote (no second standing multiplier); `directLabourCostCents`; comparable `directDeliveryOutcome` sets delivery-window standing delta (`+2` on-time, `-2` late, `-8` unfulfilled; elevator `-min(15, 5+ceil(daysLate))`), clamped 0..100; channel sale is written into the shared sales counter keyed by `channel:crop:unit`; caller-supplied prices ignored. |
| Evidence | `source-verified`. |

## Gaps / notes

- **PFM-12 (Low, new):** `DRY_RUN_DOMAINS` covers `markets` but not `logistics`; `schedule_delivery`, `haul_load` and `settle_elevator` don't accept `dry_run`, so the elevator path can't be previewed even though `sell_spot` can. Fix: add `logistics` to `DRY_RUN_DOMAINS` (or document the asymmetry).
- Delivery windows and missed-window penalties are only active when `enforceDelivery`/infrastructure is present; on a plain farm `sell_spot` settles without a booking, so the booking/basis path is optional unless the delivery infrastructure condition holds.
- Buyer-default nonpayment is not reachable from a public workflow (no writer for `buyerDefaultKey`), so the "collection with haircut" branch is dead in a normal run.
- All execution pricing is state-derived; no caller-price path found.

## Evidence matrix summary

| Sub-check | Result | Class |
|---|---|---|
| Graded-lot quote is state-derived (`spotQuoteForLot`/`settledLotPriceCents`) | yes | source-verified |
| Caller price rejected/ignored and echoed | yes | source-verified |
| Delivery booking + capacity + `SLOT_FULL` | yes | source-verified |
| Haul requires same-day booking + work order | yes | source-verified |
| Once-only elevator settlement (replay guard) | yes | source-verified |
| Missed-window penalty + standing at Night | yes (`applyDeliveryWindowMisses`) | source-verified |
| Receivables / collections | yes (`settleDueCollections`) | source-verified |
| Forward contract night settlement | yes (`settleDueForwardContracts`) | source-verified |
| Direct channel premium/standing/labour | yes | source-verified |
| `logistics` dry-run | **no** (PFM-12) | source-verified |
| Runtime behaviour | not re-probed | — |

## Post-remediation status (2026-12-31)

PFM-12 is implemented and verified: `logistics` is in `DRY_RUN_DOMAINS`, so `schedule_delivery`, `haul_load` and `settle_elevator` accept `dry_run` previews while `observe` still rejects them. See `tests/unit/price-forecast-marketer-farmer-v6.test.ts`.

