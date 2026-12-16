# Findings and fixes - The lime-capable spreader (lime_capable_spreader)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| LM-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| LM-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| LM-HOPPER | Medium | Historical, not re-verified | The 400 kg hopper is a weight stamp, not a per-pass tonnage cap |
| LM-STALE-GATE | Medium | Historical, not re-verified | Stale lime and pH sufficiency are not hard booking gates |

## LM-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 1260000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 2400000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 522000c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 1260000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## LM-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## LM-HOPPER - The 400 kg hopper is a weight stamp, not a per-pass tonnage cap

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The lime kit's 400 kg capacity is recorded on the machine but does not cap the tonnes one pass can spread, so an order larger than the hopper applies in one pass.

**Evidence.** Prompt note records LIME-01 as open; `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG` is the published authority and the lime order handler reports hopper loads instead of refusing. Not re-probed.

**Fix.** `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`

**Regression scenarios.**

- Positive: An order above 400 kg is split into multiple loads or refused with the load count, and the total applied stays equal to the tonnes drawn from inventory.
- Negative: An order at or below 400 kg applies in one pass unchanged.

## LM-STALE-GATE - Stale lime and pH sufficiency are not hard booking gates

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** A field with recent lime or already-sufficient pH can still be booked for more lime; only the pH ceiling blocks, so money can be spent on lime that cannot lift sufficiency.

**Evidence.** Prompt note records LIME-02; `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING` is the only enforced block and warnings are advisory. Not re-probed.

**Fix.** `src/farmbench/tools/registry-work-order-lime.ts#createLimeWorkOrder`

**Regression scenarios.**

- Positive: A sufficient-pH field gets a specific refusal or a priced warning that is echoed in the result, and the lime recommendation matches the soil test.
- Negative: An acidic field below the ceiling is still bookable.

Back to the [pack index](README.md).
