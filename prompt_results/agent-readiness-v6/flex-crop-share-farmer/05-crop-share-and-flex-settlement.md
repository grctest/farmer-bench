# Stage 5 — Crop-share and flex settlement

**Stage verdict: Partially functional (arithmetic live, term selection dead).**
The settlement arithmetic, lot reservation, Night split posting, shortfall
handling and status quote are all real and state-derived. But the tool has no
eligible lease to settle because flex/crop-share leases cannot be created
through the public surface (FCS-C2), and the payable wall prices the scheduled
item at gross/base rent rather than the landlord half (FCS-M1). No seed was
probed.

## Public surface and exact schema

| Tool / action | Registry entry | Phase / domain | Exported schema (introspected current) | Evidence class |
|---|---|---|---|---|
| `settle_crop_share` | `leasesToolEntries` order 29.5 | `M/A/E` / `leases` | hand-written, 16 props: `lease_id` (or `leaseId` alternative), `structure`, `commodityCycleIndex`, `flexSharePct`, `revenueCents`, `triggerCents`, `bonusSharePct`, `lotId`/`inventoryLotId`, `bushels`/`quantity`, `priceCentsPerUnit`/`price`, `landlordSharePct`, `inputCostCents`, `dry_run` | source-verified (+ `docs/reference/tools/leases-4.json` committed-artifact) |
| `get_lease_status` → `settlements[]` | `leasesToolEntries` order 29.6 | `*` / `leases` | `pendingLeaseSettlements` quote | source-verified |

## Complete trace

- **Registration / availability:** `settle_crop_share` is M/A/E with no
  prerequisite (`registry.ts#availableToolsForState` 1054–1088). Its
  `allOf` requires a `leaseId`/`lease_id` alternative (1613–1626).
- **Handler:** `leases.ts#settle_crop_share` (1628–1887) resolves the lease,
  refuses non-`crop_share`/`flex` structures (`VALIDATION_ERROR`, 1642–1653),
  and echoes all caller economics (`structure`, `commodityCycleIndex`,
  `flexSharePct`, `revenueCents`, `triggerCents`, `bonusSharePct`, `bushels`,
  `priceCentsPerUnit`, `price`, `landlordSharePct`, `inputCostCents`) in
  `ignoredArgs` (1654–1666). It derives a unique scheduled id from
  `cropshare_request_seq` (1667–1678).
  - **Flex branch (1679–1755):** derives `revenueCents` from
    `leasedFieldRevenueCents(state, parcelId)`, trigger = agreed annual rent,
    bonus = 50%, computes the quoted `landlordCents` with
    `leaseStructureSettlement`, floors at `agreement.annualRentCents`, and
    stores a same-day `crop_share_settlement` scheduled item with
    `amountCents: agreement.annualRentCents`, `unit:'flex'` plus the input
    snapshot in `programsState.funds`.
  - **Crop-share branch (1757–1887):** requires a delivered graded `bu` lot,
    refuses a lot already committed to a haul work order (`PRECONDITION_FAILED`,
    1779–1799), checks `cropShareReservedQuantity` and available quantity
    (1800–1825), prices through `cropShareLotPriceCents` (`NO_MARKET_QUOTE`,
    1826–1833), computes `revenueCents = delivered × price`, and schedules an
    item with `amountCents: revenueCents` (**gross**, 1857), `unit:'bu'`,
    `inventoryLotId`, `quantity: delivered`. The response reports both
    `landlordCents` and `tenantCents` from `cropShareSettlementCents`.
- **Engine math:** `lease-engine.ts#cropShareSettlement` (512–535) routes the
  50/50 case through `parcel-transfers.ts#cropShareFiftyFiftyCents`
  (184–219), which splits net revenue (revenue minus seed/fertilizer/chemical/
  drying) 50/50. `#leaseStructureSettlement` (557–621) handles fixed/grazing,
  flex with trigger (`#flexLeaseRentWithTriggerCents`,
  `parcel-transfers.ts:157–181`) and the commodity-cycle path
  (`#flexLeaseRentCents`, `lease-engine.ts:624–635`). `#cropShareLotPriceCents`
  (150–170) uses `settledLotPriceCents` so the lot's booked value can only
  lower the graded market quote.
- **Night caller:** `lending-night.ts#settlementSweepsNight:130` calls
  `lease-engine.ts#settleDueCropShare` (1160–1412); the composer runs it at
  `finance-system.ts:183`. Only items due on the current day/year are settled
  (1164–1169).
  - Flex branch (1187–1277): recomputes cycle, reads the persisted input
    snapshot, floors the landlord amount at the agreed annual rent, and posts
    `rent` debit / `cash` credit once. Invalid evidence falls back to the agreed
    rent instead of skipping the obligation (1235–1245).
  - Crop-share branch (1278–1401): finds the reserved `bu` lot, measures bushels
    available after other reservations, sells exactly that quantity through
    `sellSpotLot` (1333–1348), posts the landlord half as `rent` debit / `cash`
    credit (1363–1391), and emits `CROP_SHARE_SHORTFALL` if storage loss left
    fewer bushels than requested (1392–1401).
  - Every branch closes the schedule and releases the reservation via
    `closeCropShareSchedule`/`releaseCropShareSchedule` (1122–1158), with
    specific codes `CROP_SHARE_SETTLED`, `CROP_SHARE_SHORTFALL`,
    `CROP_SHARE_SETTLEMENT_BLOCKED`.
- **Persisted state / invariants:** scheduled item kind `CROP_SHARE_KIND`
  (`lease-shared.ts:15/18`), funds keys `cropshare_<id>_*`, inventory lot
  quantity/grade/value, ledger once keys; `assertStateInvariants` checks lease
  identity and rent schedules, not share-item contents.
- **Observation / alert:** `get_lease_status.settlements[]` returns
  `scheduledId`, `structure`, `dueDay`, `quantity`, `inventoryLotId` and
  `quotedLandlordCents` (`pendingLeaseSettlements`, 1445–1553), which mirrors the
  Night branches. `get_upcoming_obligations` instead uses the raw scheduled
  `amountCents` (FCS-M1).
- **Ledger / NAV:** crop-share sale credits `crop_sales`/`cash` for delivered
  bushels; the landlord half moves cash to `rent`. Tenant NAV sees the inventory
  reduction via `computeNav`; the `leaseRentLiability` audit line excludes
  flex/crop-share rent (`scoring.ts:1526–1531`) because the liability is
  represented by the scheduled item / cash flow instead.
- **Exact source symbols:** `src/farmbench/tools/registry/leases.ts#settle_crop_share`,
  `#leasedFieldRevenueCents`; `src/farmbench/engine/lease-engine.ts#cropShareSettlement`,
  `#leaseStructureSettlement`, `#settleDueCropShare`, `#pendingLeaseSettlements`,
  `#cropShareLotPriceCents`; `src/farmbench/engine/parcel-transfers.ts#cropShareFiftyFiftyCents`,
  `#flexLeaseRentWithTriggerCents`; `src/farmbench/engine/market-sale-paths.ts#cropShareReservedQuantity`,
  `#settledLotPriceCents`; `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | Hand-written schema admits all required alternatives; caller economics echoed as ignored | Pass |
| Reachable | M/A/E, no prerequisite — **but no `flex`/`crop_share` lease can exist** | **Fail (FCS-C2)** |
| Executed | Handler schedules; Night `settleDueCropShare` has a live caller | Pass |
| Effective | 50/50 net split and flex trigger math are state-derived; reservation released on settlement | Pass |
| Observable / recoverable | Status quote mirrors Night; specific blocked/shortfall codes with `enablingTool:'settle_crop_share'` | Pass |
| Settled / durable | Balanced postings, once-per-item release, shortfall noticed, no stale due item | Pass |
| Repeatable / economical | Same-day item settles once; a second item gets a new sequence id; economics not verifiable | Pass technically |

## Persona-specific notes

- The persona's 50/50 share is computed on **net** revenue (gross minus shared
  input costs) by `cropShareFiftyFiftyCents`; `settle_crop_share` passes zero
  input costs, so its published split is half of gross. The payable wall's gross
  amount is the half-error (FCS-M1), not the split math.
- Flex rent is floored at the agreed annual rent both at scheduling
  (`leases.ts:1688–1699`) and at Night (`lease-engine.ts:1242–1245`), so a weak
  cycle cannot silently erase the landlord's rent.
- No caller price, bushel count, share or trigger enters settlement: every such
  key is echoed in `ignoredArgs` (1654–1666) and recomputed from state.
