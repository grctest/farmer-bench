# 05 — Crop-share and flex settlement

**Question:** can a crop-share or flex lease schedule and settle at Night with correct math and without caller economics minting or erasing value?

**Evidence class:** source-verified only. Runtime not probed.

## Tools traced

| Tool | Domain / action | Phase | Required | Schema | Evidence |
|---|---|---|---|---|---|
| `settle_crop_share` | leases / settle_crop_share | `M/A/E` | `leaseId`\|`lease_id` | hand-written closed schema | source-verified |

## Trace

### Scheduling — `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (order 29.5)

- **Rejects:** `UNKNOWN_LEASE`; structure not `crop_share`/`flex` → `VALIDATION_ERROR` ("only crop_share and flex leases settle through shares") — a fixed lease cannot be double-charged.
- **Caller economics:** `structure`, `commodityCycleIndex`, `flexSharePct`, `revenueCents`, `triggerCents`, `bonusSharePct`, `bushels`, `priceCentsPerUnit`, `price`, `landlordSharePct`, `inputCostCents` are all echoed in `ignoredArgs` and never used. Revenue is derived by the engine.
- **Flex branch:** `cycle = commodityCycleIndex(state.market)`; `revenueCents = leasedFieldRevenueCents(state, parcelId)` (current-year `crop_sales` postings matching parcel/field/lot ids, else current-year lot value); `trigger = agreement.annualRentCents`; `bonusSharePct = 50`; `landlordCents = max(leaseStructureSettlement({structure:'flex',...}), annualRentCents)`; schedules a `crop_share_settlement` item (`unit:'flex'`, `dueDay = clock.day`, `dueYearIndex = clock.yearIndex`) plus `programsState.funds` `cropshare_<id>_*` inputs.
- **Crop-share branch:** requires a `bu` inventory lot with quantity > 0 and no active non-terminal `haul_grain` work order (`PRECONDITION_FAILED` + `cancel_work_order`); `available = lot.quantity − cropShareReservedQuantity(state, lot.id)`; caller `quantity` must be a positive safe integer ≤ available (`INSUFFICIENT_INVENTORY`/`VALIDATION_ERROR`); `price = cropShareLotPriceCents(state, lot)` (market quote, booked value may only lower it); `revenueCents = delivered × price`; `landlordSharePct = 0.5`; schedules `unit:'bu'`, `inventoryLotId`, `quantity: delivered`, `amountCents: revenueCents`; records `cropshare_<id>_sharePct`.
- **Reservation:** `cropShareReservedQuantity` (`market-sale-paths.ts`) reserves the scheduled bushels from sell/haul/process paths.
- **Boundary defect FC-2:** `normalizeToolArgKeys` mirrors numeric `quantity` → `quantityKg`; the closed hand-written schema lacks `quantityKg`, so the whole crop-share branch is rejected at `validateToolArgs` before the handler runs. `bushels` is accepted but the handler reads only `quantity`.
- **Duplicate flex schedules (FC-9):** no guard against scheduling flex twice per lease/year; each posts rent again at Night.

### Night settlement — `src/farmbench/engine/lease-engine.ts#settleDueCropShare`

- **Night caller:** `settlementSweepsNight` (`lending-night.ts`) in `createFinanceSystem`, after comply/tax/FSA sweeps and before `renewLeasesOnNoticeDay`.
- **Selection:** `scheduled` items `kind === CROP_SHARE_SETTLEMENT_KIND`, matching `dueYearIndex` and `dueDay === clock.day`.
- **Flex:** reads persisted `revenueCents`/`triggerCents`/`bonusSharePct`/`yearIndex`; refuses a stale-year record; computes `leaseStructureSettlement({structure:'flex', ...})`; floors at the base annual rent; posts `rent` debit / `cash` credit; if <= 0, closes with `CROP_SHARE_SETTLEMENT_BLOCKED`. No shortfall/cash check — the post can drive cash negative.
- **Crop-share:** finds the lot, `reservedByOthers = cropShareReservedQuantity(..., except id)`, `delivered = min(requested, available)`; prices via `cropShareLotPriceCents`; calls `sellSpotLot` for the delivered bushels at the settled price (`crop_sales` credit/cash) and then posts `rent` debit for `cropShareSettlement(gross, 0.5, 0).landlordCents` (i.e. `cropShareFiftyFiftyCents` with zero input costs); on `delivered < requested` emits `CROP_SHARE_SHORTFALL`; otherwise `CROP_SHARE_SETTLED`.
- **Reservation release:** `releaseCropShareSchedule` deletes `cropshare_<id>_*` funds and removes the scheduled item (this fires in both settle and block paths).
- **Value integrity:** all economics derive from persisted market quotes and delivered quantities; a caller cannot pass price/share/trigger inputs that affect the post. A caller can pick any lot (FC-6) and can schedule multiple flex rows (FC-9).

### Readout

- `pendingLeaseSettlements` mirrors both branches and returns `quotedLandlordCents` (null when blocked). `get_lease_status` includes it. `upcomingObligationItems` still reports the gross/base `item.amountCents` (FL-5), so the two readouts disagree.

## Evidence matrix

| Required property | Observed | Source symbol | Class |
|---|---|---|---|
| Structure-derived inputs | structure + annual rent read from agreement; caller economics ignored | `settle_crop_share` handler | source-verified |
| Crop-share bushels/price/share math | `delivered × quote`, 50/50 split, input cost 0 | `cropShareSettlement` / `cropShareFiftyFiftyCents` | source-verified |
| Flex revenue/trigger/bonus | base + 50% of revenue above base, floored at base | `flexLeaseRentWithTriggerCents` | source-verified |
| Scheduled item + Night split | `crop_share_settlement` kind, `settleDueCropShare` | `lease-engine.ts#settleDueCropShare` | source-verified |
| Caller cannot mint | price = settled market quote; quantity ≤ available | `cropShareLotPriceCents` | source-verified |
| Crop-share reachable | **No** — FC-2 (`quantity` rejected) | `validateToolArgs` | source-verified |
| Flex reachable | yes (`leaseId` only) | `settle_crop_share` handler | source-verified |
| Shortfall handled | `CROP_SHARE_SHORTFALL` + reservation release | `settleDueCropShare` | source-verified |
| Shared obligation readable | quote value available in `pendingLeaseSettlements`; wall wrong (FL-5) | `pendingLeaseSettlements` / `upcomingObligationItems` | source-verified |

## Stage result

- **Exposed:** yes; `settle_crop_share` schema is closed and blocks its own crop-share argument (FC-2).
- **Reachable:** flex yes; crop-share no via dispatcher.
- **Executed:** flex Night split posts; crop-share branch only reachable by direct handler call (not via the public tool).
- **Effective:** shares post into `rent` and cash; reservation prevents double-sale.
- **Settled/durable:** reservation released; scheduled item removed; once-ness comes only from removal (no idempotency key).
- **Outcome: partially functional** (flex works; crop-share blocked).

