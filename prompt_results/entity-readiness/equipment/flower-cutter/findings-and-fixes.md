# Findings and fixes - The flower cutter (flower_cutter)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| FC-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| FC-CUT-SETTLEMENT | High | Historical, not re-verified | `cut_flowers` is an advertised work-order operation with no crop-scope gate and no settlement |
| FC-CREW-SPECIALTY | Medium | Historical, not re-verified | The settled flower operation requires the generic machine-operator specialty |
| FC-COOLER-ADVISORY | Medium | Historical, not re-verified | Cooler capacity is advisory for cut acceptance |

## FC-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 450000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 850000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 184875c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 450000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## FC-CUT-SETTLEMENT - `cut_flowers` is an advertised work-order operation with no crop-scope gate and no settlement

**Severity:** High  
**Status:** Historical, not re-verified

**Claim.** The operation is advertised on the catalog row but does not settle a cut through the crop completion path the way harvest does, so an agent can book it without a graded stem lot.

**Evidence.** Prompt note records FC-H1 as High; operations are `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` and completion is `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`. Not re-probed.

**Fix.** `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS`

**Regression scenarios.**

- Positive: A `cut_flowers` order settles the same persisted cut counter, bunch lot and grade as the whole-field flower harvest path.
- Negative: A cut on an out-of-scope crop is refused at activation with the scope code.

## FC-CREW-SPECIALTY - The settled flower operation requires the generic machine-operator specialty

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The operation's specialty mapping resolves to the generic machine operator rather than a flower-cutting crew role, so the crew binding is weaker than the prompt claims.

**Evidence.** Prompt note records FC-M2; mapping is `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`. Not re-probed.

**Fix.** `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`

**Regression scenarios.**

- Positive: A hand without the cutting qualification cannot bind a flower cut, while a qualified cutter can.
- Negative: A non-flower harvest still accepts a machine operator.

## FC-COOLER-ADVISORY - Cooler capacity is advisory for cut acceptance

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The cooler-full check does not hard-block a cut, so bunches can be cut with nowhere to hold them and lose vase life.

**Evidence.** Prompt note records FC-M1; capacity is `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` reached through `holdFlowers`. Not re-probed.

**Fix.** `src/farmbench/tools/registry/storage.ts#holdFlowers`

**Regression scenarios.**

- Positive: A full cooler blocks the cut with the cooler-enabling tool, and the bunches are not minted.
- Negative: A cooler with room accepts the cut unchanged.

Back to the [pack index](README.md).
