# Findings and fixes - The TMR mixer wagon (tmr_mixer)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| TMR-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| TMR-COLD-CAP | Medium | Open | No annual cap on cold-exposure condition loss |
| TMR-TANK-FUEL | High | Historical, not re-verified | The wagon's virtual fuel tank cannot be refuelled |
| TMR-TANK-CATALOG | Medium | Open | No catalog fuel tank for the wagon |

## TMR-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 1800000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 3500000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 761250c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 1800000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## TMR-COLD-CAP - No annual cap on cold-exposure condition loss

**Severity:** Medium  
**Status:** Open

**Claim.** `machineColdExposureLossPct` can charge up to 8% condition per exposed night. `applyMachineColdExposure` decays the loss as `1/(1+0.25n)` over the year's exposures but never caps the number of exposures or the annual total, so an unstored machine parked out all winter keeps losing condition past the point where storage would have paid.

**Evidence.** Source-verified: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` computes `min(8, severity x (4 + coldStartRisk x 16))`; `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` multiplies by `max(0.1, 1/(1+exposureCount*0.25))` and increments `coldExposureCount` with no cap, applying condition through `withRecomputedResale`.

**Fix.** `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

**Regression scenarios.**

- Positive: A laid-up machine takes zero exposure loss, and an exposed machine accumulates bounded loss with a documented annual cap.
- Negative: A machine exposed for every freezing night of a season must not fall below `GROUNDED_CONDITION` purely from cold exposure without an intentional, disclosed design.

## TMR-TANK-FUEL - The wagon's virtual fuel tank cannot be refuelled

**Severity:** High  
**Status:** Historical, not re-verified

**Claim.** Mixing draws from a virtual tank seeded at the 100 L default, but the `refuel` tool does not bind the TMR mixer, so the mix loop dead-ends at the 5 L reserve with no recovery action.

**Evidence.** Prompt note records TMR-F01 as High. The tank default is `TMR_DEFAULT_TANK_CAPACITY_L` in the `mix_tmr` handler and the refuel surface is `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`. Not re-probed here.

**Fix.** `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`

**Regression scenarios.**

- Positive: Refuelling a TMR mixer restores its tank above the reserve and a subsequent mix completes; the tank appears in `get_machinery_status`.
- Negative: A mix at the reserve stops with a specific code naming `refuel` as the enabling tool and produces no partial ration.

## TMR-TANK-CATALOG - No catalog fuel tank for the wagon

**Severity:** Medium  
**Status:** Open

**Claim.** The equipment row has no `fuel_capacity_l`, so the wagon uses a hard-coded 100 L default rather than a published capacity; a catalog edit cannot tune it and the agent cannot read it from the machine.

**Evidence.** Committed-artifact: `src/farmbench/catalog/data/equipment.json` tmr_mixer has no `fuel_capacity_l`; `defaultFuelCapacityL` in `src/farmbench/engine/machinery.ts` supplies kind defaults instead.

**Fix.** `src/farmbench/catalog/data/equipment.json (tmr_mixer fuel_capacity_l)`

**Regression scenarios.**

- Positive: The catalog states the wagon tank and both status and refuel read the same number.
- Negative: A missing catalog tank must not silently differ between the mix handler and the status tool.

Back to the [pack index](README.md).
