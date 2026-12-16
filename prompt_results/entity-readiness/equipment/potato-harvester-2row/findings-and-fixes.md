# Findings and fixes - The potato harvester (2-row trailed) (potato_harvester_2row)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| PH-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| PH-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| PH-CUSTOM-HIRE | Medium | Historical, not re-verified | No potato-lift contractor service |
| PH-STORE-PREFLIGHT | Medium | Historical, not re-verified | Full-store preflight covers bushel lots only |

## PH-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 3570000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 6800000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 1479000c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 3570000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## PH-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## PH-CUSTOM-HIRE - No potato-lift contractor service

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The contractor pool has no potato-lifting service, so an agent without the harvester cannot hire the lift it can hire for combining or spraying, and the buy-versus-hire comparison is one-sided.

**Evidence.** Prompt note records HARV-01 as Medium; contractor services are `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_IDS`. Not re-probed.

**Fix.** `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_IDS`

**Regression scenarios.**

- Positive: A potato field can be lifted by a quoted contractor crew when the owned harvester is out of service, and the quote is comparable to ownership.
- Negative: Booking a lift must not move tubers without the crew-days actually reserved.

## PH-STORE-PREFLIGHT - Full-store preflight covers bushel lots only

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The capacity preflight for lifting is bushel-oriented, so a full root cellar measured in hundredweight can be missed and a lift can proceed into no storage.

**Evidence.** Prompt note records HARV-02; root occupancy authority is `src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt` and capacity `#storageCapacityAvailable`. Not re-probed.

**Fix.** `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`

**Regression scenarios.**

- Positive: A full root cellar blocks the lift with the storage-enabling tool, whatever the lot unit.
- Negative: A cellar with room accepts the lift and the cwt reconciles.

Back to the [pack index](README.md).
