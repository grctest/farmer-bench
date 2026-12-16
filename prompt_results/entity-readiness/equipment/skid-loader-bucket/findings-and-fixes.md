# Findings and fixes - skid loader bucket (skid_loader_bucket)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| SLB-USED-NAV | Medium | Open | Used purchase mints NAV far below its price |
| SLB-CONSTRUCT-GAIN | Critical | Historical, not re-verified | Construct condition gain is a flat 10 points, not priced by work performed |
| SLB-CONFIGURE-BEFORE-BIND | Medium | Historical, not re-verified | Configure-before-bind is refused |

## SLB-USED-NAV - Used purchase mints NAV far below its price

**Severity:** Medium  
**Status:** Open

**Claim.** A used unit costs 75000c but is minted at condition 58 with 2,000 h. Its NAV is full-condition 150000c x 0.58 x (1 - 0.40 hours wear - 0.10 age) x retained 0.75 haircut = about 32625c, so roughly half the purchase price vanishes from NAV at acquisition (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` lines minting `USED_MACHINE_CONDITION`).

**Evidence.** Source-verified arithmetic over `src/farmbench/engine/machinery.ts#realisticResaleValueCents`, `#appraisalResaleCents` and `USED_MACHINE_SALE_HAIRCUT_PCT` 0.25; the buy handler stamps `fullConditionValueCents = purchase_price_cents` for used units.

**Fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents`

**Regression scenarios.**

- Positive: Buying a used unit at 75000c and selling it immediately through `sell_machine` reconciles to the minted NAV with no double haircut, and a new-vs-used NAV comparison shows the used discount without an unexplained drop.
- Negative: A used purchase followed by an immediate sale must not realize less than the published condition/hours basis, and the opening NAV delta must equal (sale quote - price paid) exactly once.

## SLB-CONSTRUCT-GAIN - Construct condition gain is a flat 10 points, not priced by work performed

**Severity:** Critical  
**Status:** Historical, not re-verified

**Claim.** `applyStructureConstruction` grants a flat `CONSTRUCT_CONDITION_GAIN_PCT` of 10 per completed construct order regardless of hours, site damage or attachment, so one short order repairs as much as a long one and the attachment's quality does not change the outcome.

**Evidence.** Prompt note records EQ-C1 as Critical; the authority is `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` (idempotent on `lastConstructWorkOrderId`). Not re-probed.

**Fix.** `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction`

**Regression scenarios.**

- Positive: A longer, better-equipped construct order restores proportionally more condition, and the same order replayed restores nothing extra.
- Negative: A minimal order still restores at least its priced minimum once.

## SLB-CONFIGURE-BEFORE-BIND - Configure-before-bind is refused

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** An agent cannot configure an attachment until a work order is already bound, so the documented plan-then-bind order fails.

**Evidence.** Prompt note records SLB-02 as Medium; the configure handler is `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`. Not re-probed.

**Fix.** `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`

**Regression scenarios.**

- Positive: Configuring a purchased attachment before any order succeeds and the later order sees the configuration.
- Negative: Configuring an unowned attachment is still refused.

Back to the [pack index](README.md).
