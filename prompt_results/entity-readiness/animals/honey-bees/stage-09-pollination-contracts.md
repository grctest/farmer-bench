# Stage 9 - Pollination contracts and crop sensitivity

## Verdict

**Partially functional.** Hive service really reaches crop yield and contracts really settle with once-keyed cash legs and bloom-spray penalties, but settlement requires flowering on the settlement day (HB-02), the booking-deposit cash gate contradicts its receipt posting (HB-03), calendar-fallback offers cannot deliver (HB-04), and potato is a bloom crop with no pollination sensitivity (HB-14).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=offers/accept_contract/cancel_contract/inspect_contracts` | `manageApiaryContracts` | source-verified |
| Reachable | Offers need a field stand with a pollination host or the nectar-season fallback; acceptance needs live unreserved hives, a window that has not started, and cash >= 25% deposit | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers`, `manageApiaryContracts` | source-verified |
| Executed - service | `effectiveHives` = sum of health/100 * placementFactor for live unreserved colonies; `rentedHivesForField` adds contracted colonies to their seam field; `pollinationFactor` converts coverage and forage into a 0.85-1.15 yield multiplier | `src/farmbench/engine/bees.ts#effectiveHives`, `#rentedHivesForField`, `#pollinationFactor` | source-verified |
| Effective - yield | Agronomy computes hives once, then per field calls `canonicalPollinationFactor` at flowering; the factor accumulates into `biologicalYieldPerAcre` at harvest | `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`, `src/farmbench/engine/phenology.ts` | source-verified |
| Sensitivity | pumpkin 1, canola/sunflower 0.5, alfalfa 0.5, soybean 0.25; required hives/acre pumpkin 1, canola/sunflower/alfalfa 0.5, soybean 0.25 | `src/farmbench/engine/bees.ts#CROP_POLLINATION` | source-verified |
| **Potato** | Potato is in `BLOOM_CROPS` (hive placement) but has no `CROP_POLLINATION` row, so sensitivity and required hives are 0 and `pollinationFactor` returns 1 | `CROP_POLLINATION`, `src/farmbench/engine/apiary-quality.ts#BLOOM_CROPS` | source-verified (HB-14) |
| Executed - settlement | Settles at `endDay` night: delivered colonies need a seam field whose stand is a live pollination host, **currently flowering**, with at least one bloom-overlap day; fee factor = (1 - dock) * forage * coverage * risk factor | `createApiarySystem`, `contractBloomSpray` | source-verified |
| **Settlement defect** | `deliveredColonyIds` rejects a colony when the field is no longer flowering on `endDay`, even when `bloomOverlapDays > 0` recorded real service; that contract settles as `booking` at 25% | `createApiarySystem` | source-verified (HB-02) |
| **Fallback defect** | The calendar/nectar-season offer has no `fieldId`; acceptance creates no seam, and delivery requires a seam field, so it can only ever settle as booking (25%) | `pollinationOffers`, `manageApiaryContracts`, `createApiarySystem` | source-verified (HB-04) |
| **Deposit defect** | Acceptance requires `cash >= deposit` and names `sell_product`/`borrow_operating_line`, but posts `cash` **debit** / `custom_work` credit - it receives the deposit. Cancellation and colony-loss reconciliation reverse it (`custom_work` debit / `cash` credit). | `manageApiaryContracts`, `reconcileApiaryContractsAfterColonyLoss` | source-verified (HB-03) |
| Effective - breach | Bloom spray evidence comes from persisted `spray_field` work orders inside the window, not a caller label; uncoordinated bloom spray docks 25% of the fee and hits beekeeper standing/complaints. Spray drift can also cost 5 health on a 0.1 roll | `apiary-gates.ts#contractBloomSpray`, `apiary-quality.ts#beekeeperFallout`, `createApiarySystem` | source-verified |
| Settled/durable | Deposit, settlement and refund are once-keyed on weather-independent offer identity; settled contracts keep history colony ids; accepted contracts must name live colonies | `src/farmbench/engine/apiary-booking-fee.ts`, `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | source-verified |
| Observable | Offer id, risk label, required hives, coverage shortfall, settlement basis and fee factor are returned/recorded; alerts name split/withdrawal and dead colonies | `manageApiaryContracts`, `createApiarySystem`, `apiaryAlerts` | source-verified |

## Trace

The happy path is real: accept a field-timed offer before bloom, the tool reserves hives and writes their seams to the field, agronomy adds their service only to that field, and settlement pays `fee * fulfilled * (1-dock) * forage * coverage * risk`. The three contract defects each break one edge of that path rather than the core: HB-02 under-pays a contract whose bloom ended before the window's last day, HB-04 makes the no-field fallback undeliverable, and HB-03 gates a receipt on the payer's cash.

Bloom-spray breach is a genuine penalty, not a warning: it docks the fee and damages standing. It does not necessarily kill a colony - the kill mechanism is the 5-point drift health loss on the apiary roll - so "spraying the bloom kills colonies" is only probabilistically true.

## Findings

- **HB-02 (Medium)** - settlement requires current-day flowering on top of recorded bloom overlap.
- **HB-03 (Medium)** - cash gate on a deposit that is booked as a cash receipt.
- **HB-04 (Medium)** - calendar-fallback contracts cannot settle as delivered.
- **HB-14 (Low)** - potato is a bloom crop with zero pollination sensitivity.
