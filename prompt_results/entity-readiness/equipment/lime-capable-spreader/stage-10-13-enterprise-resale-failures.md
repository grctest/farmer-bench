# Stages 10-13: resale/NAV, failures, profit

Entity `lime_capable_spreader`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 10 - Resale, auction and NAV

`sell_machine` prices `realisticResaleValueCents` (condition x hours/age haircut), nets
3% commission + 15,000c transport, and posts cash/equipment/gain/loss once
(`src/farmbench/tools/registry/machinery.ts:1445-1577`;
`src/farmbench/engine/machinery.ts:565-580,1973-1992`). Auction settlement uses
4%/yr depreciation to a 0.4 floor with +/-10% noise and a 7,500c relist
(`src/farmbench/tools/registry/machinery-auction.ts:25-498`;
`src/farmbench/engine/machinery.ts:1689-1705,1822-1895`). Machinery resale is a scored NAV
bucket (`src/farmbench/engine/scoring.ts:574-575,681,703`).

| Claim | Evidence | Class |
|---|---|---|
| Private sale quote/settlement/posting | registry/machinery.ts:1495-1555 | source-verified |
| Auction depreciation/noise/relist | machinery.ts:1689-1705,1822-1895; machinery-auction.ts:25-498 | source-verified |
| No caller price | machinery-auction.ts:113-114,254-255 | source-verified |

Note: factory options are capitalised into `fullConditionValueCents` and
`purchaseCostCents` at configure (`machinery-configure.ts:514-527`), so the 60,000c kit is
part of the resale basis. Stage result: **fully functional**.

## Stage 11 - Failure modes and recovery

| Failure | Code / behaviour | Evidence | Class |
|---|---|---|---|
| No kit | `LIME_SPREADER_REQUIRED` + `configure_machine` | registry-work-order-lime.ts:158-165 | source-verified |
| No spreader | `LIME_SPREADER_REQUIRED` + `buy_machine` | registry-work-order-lime.ts:142-157 | source-verified |
| No lime inventory | `INSUFFICIENT_INVENTORY` | registry-work-order-lime.ts:103-109 | source-verified |
| High pH | `LIME_AGRONOMIC_WINDOW_CLOSED` | registry-work-order-lime.ts:166-172 | source-verified |
| Bad rate | `VALIDATION_ERROR` (0,10] t/ac | registry-work-order-lime.ts:62-76 | source-verified |
| Mud/frost/grounded | wear/rate gates | machinery.ts:173-216,374-381 | source-verified |
| Dry tractor tank | order pause + `refuel` | machinery-system.ts:420-430,514-519 | source-verified |
| Rejected quote/sale | `INSUFFICIENT_CASH`, `SALE_REQUIRES_LIEN_RELEASE` | machinery-repair.ts:283-285; machinery-auction.ts:177-192 | source-verified |

Stage result: **fully functional**.

## Stage 12 - Profit, invariants and repeatability

Unique machine ids and value bounds are asserted (`src/farmbench/engine/state/invariants.ts:1259,1449-1455`);
machinery NAV and weight are scored (`scoring.ts:574-575,681,703,800`). A second season's
persistence follows from additive writes but was not re-probed.

**Economic result: not established.** Source arithmetic can show the 2,400,000c price,
60,000c kit, lime value and diesel, and the pH response curve, but cannot prove a liming
year repays them. The pH response saturates at 2 t/ac (`soil.ts:726`), so marginal tons
above that add cost without further pH movement - a concrete economic caution, not a
measured profit. Stage result: **partially verifiable**.
