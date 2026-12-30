# Stage 11 — Ledger, NAV and settlement

**Prompt scope.** Verify `advanceWaterOpsNight`, `applyIrrigateCompletion`, `irrigate_field`,
`winterise_irrigation`, `manage_water_ops` and the power/fuel posting charge integer litres and cents
once; a denied irrigation posts no cash; and the right or source contributes correctly to NAV or
obligations.

## Evidence matrix

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Irrigation settlement | `applyIrrigateCompletion` books `utilities` debit / `cash` credit at `costCents` when `costCents > 0`, writes `finance.cashCents` | `engine/water-rights.ts`, `engine/ledger.ts#postLedgerEntry` | source-verified |
| Denied posts nothing | burst gate, no-right, appliedMm ≤ 1e-9 all return before the ledger call; the over-allocation path records a violation, not cash | `engine/water-rights.ts#applyIrrigateCompletion` | source-verified |
| Integer cents | `irrigationEnergyCostCents` rounds and asserts `Number.isSafeInteger`; ledger amounts are integer cents | `engine/water-rights.ts` | source-verified |
| Right purchase | `buy_water_right` books `land` debit / `cash` credit at the derived price | `tools/registry/water.ts` | source-verified |
| Winterisation | `createWinteriseIrrigationWorkOrder` books 6,000¢ once per crop year, guarded by `ALREADY_WINTERISED` / `ALREADY_BOOKED` | `registry-work-orders.ts` | source-verified |
| Burst charge once | Night posts `repairs`/`cash` via `postOnceKeyedLedgerEntry` (`burstIrrigationRepairOnceKey(fieldId, year)`); sets `burstCostPosted`; `repair_burst_pipe` skips the charge when already posted | `agronomy-charges.ts`, `agronomy.ts`, `infrastructure.ts` | source-verified |
| Water ops | `manage_water_ops` frost arm 18,000¢, trough heater 3,500¢, pivot service 6,000¢, all via `pay()`/`postLedgerEntry` | `engine/water-operations.ts` | source-verified |
| Night systems | `advanceWaterOpsNight` resolves frost arms; `settleAgronomyCharges` bills burst repairs; `runTick` calls them | `engine/water-operations.ts`, `agronomy.ts`, `labor-system.ts#advanceWaterOpsNight` | source-verified |
| NAV | `scoring.ts#waterRightCapitalCents` adds `acres × 1,000¢` for non-expired rights | `engine/scoring.ts` | source-verified |
| Obligations | no water-right recurring obligation; burst/winterisation are one-off charges | source-verified |
| Reviewability | ledger markers and invariant checks prevent negative/duplicate cash | `engine/ledger.ts`, `state/invariants*` | source-verified |

## Once-only check

- Burst repair: double-charged only if both `settleAgronomyCharges` and `repair_burst_pipe` post; the
  `burstCostPosted` marker and the once-key prevent the second post. Verified in source.
- Winterisation: the already-winterised and pending-order guards stop a second 6,000¢ post in the same
  crop year.
- Irrigation pass: the id is `IRR-<orderId>` and the order completes once; `applyIrrigateCompletion`
  also guards the capacity-clamp/burst notices by id.
- `get_water_status` / `get_field_status` are read-only and never post.

## Defect

- **IEW-09 (Low):** `waterRightCapitalCents` counts lazily created default rights (created by
  `assertIrrigationOrderGates` → `ensureFieldWater` on `irrigation_pivot`/`home_yard` parcels without a
  purchase) at 1,000¢/acre, so an unpurchased allocation adds NAV.

## Result

**Pass with caveat.** Cash, integer cents and once-only guards are wired; denied irrigation posts
nothing. NAV residual is counted correctly for purchased rights but also counts unpurchased defaults
(IEW-09). No runtime probe executed.
