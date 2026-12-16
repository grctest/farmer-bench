# Findings and fixes - skid loader pallet forks (skid_loader_forks)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| FRK-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| FRK-CONSTRUCT-GAIN | Critical | Historical, not re-verified | Construct condition gain is a flat 10 points, not priced by work performed |
| FRK-CONFIGURE-BEFORE-BIND | Medium | Historical, not re-verified | Configure-before-bind is refused |

## FRK-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 82500c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 165000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 35888c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 82500c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## FRK-CONSTRUCT-GAIN - Construct condition gain is a flat 10 points, not priced by work performed

**Severity:** Critical  
**Status:** Historical, not re-verified

**Claim.** Every completed construct order grants `CONSTRUCT_CONDITION_GAIN_PCT` 10 regardless of hours, damage or attachment.

**Evidence.** Prompt note records EQ-C1 as Critical; authority `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`. Not re-probed.

**Fix.** `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`

**Regression scenarios.**

- Positive: Condition gain scales with priced work and an id replay adds nothing.
- Negative: A minimal order still restores its priced minimum once.

## FRK-CONFIGURE-BEFORE-BIND - Configure-before-bind is refused

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** Configuration requires an already-bound work order.

**Evidence.** Prompt note records FRK-02; `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`. Not re-probed.

**Fix.** `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`

**Regression scenarios.**

- Positive: A purchased attachment can be configured before an order and the order sees it.
- Negative: An unowned attachment is still refused.

Back to the [pack index](README.md).
