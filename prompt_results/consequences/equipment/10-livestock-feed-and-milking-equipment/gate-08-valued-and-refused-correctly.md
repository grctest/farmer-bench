# Gate 8 — Valued and refused correctly

## Scope

Milk grade/SCC/spoilage and machine resale/auction/collateral must consume the
same persisted truth; no caller label or weaker outlet may launder refused milk
or damaged assets.

## Milk valuation and refusal

Evidence class: **source-verified**.

1. **Collection-time lot truth.** `registry-livestock.ts` collect computes
   `deriveMilkComponents` → `milkComponentPricing` (component multiplier × SCC
   discount, clamp 0–1.25) → `milkGrade` and stores `milkFatPct`,
   `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier` on the inventory lot.
   Caller overrides are echoed/ignored (`observedTankTempC`, `tankTempC`
   ignored). Lot truth is frozen; later herd SCC cannot reprice it.
2. **Shared outlet gate.** `registry-livestock-sales.ts#sell_product` calls
   `milkOutletBlock` over `bulkTankObservation` (head-weighted unclamped
   temperature), aggregate settled lot quality, and `sharedOutletLotBlock`.
   It computes `grade`, `sccDiscountFactor`, `dumpShare`, `payableMultiplier`
   capped at `milkPayableCeiling` (1.25 processor / 1.0 alternate), and
   refuses:
   - `LOT_BLOCKED` for a quarantined/hold lot,
   - `SCC_REJECTED` for `sccPriceAdjustmentCentsPerCwt` reject (≥750k),
   - `DUMPED` at `dumpShare >= 1` (tank ≥9 °C),
   - `MILK_HOLD`/`SCC_DUMPED`/`COOLER_FAILURE` as mapped sale codes.
   `MILK_OUTLET_OVERRIDE_KEYS` (grade, premium, priceCents, buyer, etc.) are
   echoed in `ignoredArgs` and never applied.
3. **Settlement.** `milkSettlementValueCents(baseRevenue, payableMultiplier)`
   then `×(1−dumpShare)` then `×(1−milkSpoilageShare)` (spoilage from warm tank
   × uncollected days). `milkCollectValueCents` and `milkSettlementValueCents`
   are integer-cent.
4. **Alternate outlets inside `sell_product`** (`donation`, `feed_diversion`,
   `custom_slaughter`, `insurance`, `salvage`, `collateral`) share the same
   `milkOutletBlock`; payable ceiling is 1.0 for non-processor. They cannot pay
   more than the processor.

## Machine valuation and resale

1. `eachMachine.resaleValueCents` is written through `withRecomputedResale` and
   includes `realisticResaleValueCents` (condition + hours haircut). `computeNav`
   sums it; `forcedLiquidationNav` applies the liquidation haircut.
2. `sell_machine` uses `machineSaleQuoteCents` → `auctionSettlement`
   (3% commission + 15,000c transport) → ledger `cash` debit and
   `equipment`/`other_income`/`losses` balancing. Caller price keys are echoed
   in `ignoredArgs`.
3. Refusals: leased (`LEASED_MACHINE`), lien (`SALE_REQUIRES_LIEN_RELEASE`),
   in use (`MACHINE_IN_USE`), sprayer dirty, uncontained boom spill.
4. `machineBookValueCents`/`gainCents`/`lossCents` keep NAV from minting on
   resale; `machineSaleQuoteCents` uses the same condition/hours basis as NAV.

## Anti-laundering attempts

| Attempt | Result |
|---|---|
| Relabel milk grade / pass `grade`/`priceCents`/`buyer`/`sccOverride` | Ignored and echoed (`MILK_OUTLET_OVERRIDE_KEYS`); lot truth wins. |
| Sell warm/high-SCC milk through `sell_product outlet=donation/feed_diversion/...` | Same `milkOutletBlock` gate; refused at SCC reject/full dump; partial dump reduces price. |
| Sell through a different processor | Single gate; `processor` is the default outlet; no alternative buyer bypass. |
| Donate warm milk through `donate` (community tool) | **Bypasses milk temperature gate** — `donate` uses `lotConsumptionBlock`/`neighbourSaleBlock`/`sharedOutletLotBlock`, none read `tankTempC`/`dumpShare` or SCC. Lot still must be traceable, residue-pass and non-quarantined. See F-09. |
| Feed diversion / custom slaughter | Only available as `sell_product outlet` for milk and go through `milkOutletBlock`. |
| Insurance / salvage / collateral for refused milk | Same outlet gate inside `sell_product`. |
| Sell/pledge damaged machine | `sell_machine` checks lien/in-use/lease and prices at current condition; `computeNav` reads same resale. No caller price. |
| Repair to 100 then resell | Repair preserves `lastFireEventId`/history; resale uses condition; total cost ≥ NAV uplift (dealer quote floor). |
| Second repair claim | `REPAIR_ALREADY_PENDING` / `JOB_ALREADY_OPEN` / `ALREADY_CONTAINED`; once-keys. |
| Asset sale after binding tank/parlor | Blocked (`MACHINE_IN_USE`) with no unbind — over-refusal rather than laundering. See F-04. |
| Year rollover to clear damage | No reset (Gate 5). |

## Issue: donation outlet

`donate` (`registry/community.ts`) calls `lotConsumptionBlock` (grade hold,
traceability, residue), `neighbourSaleBlock` (shared lot gate for quarantine and
finished goods) and `lotSettlementGuard` (lien, holds). It does **not** call
`milkOutletBlock` and never reads `herd.tankTempC` or the milk lot's SCC/dump
share. A lot collected at 3 °C can be donated after the tank warms, avoiding
the dump/disposal that `sell_product` would apply. This is a live anti-laundering
gap for this asset group (N8).

Also, `manage_dairy clean_spill` clears only `herd.incident` severity and does
not lift a `productSpill`/`quarantined` lot stamp; that lift only happens via
`cleanDairyProductSpill` when the machine spill completes at Night. The notice
message ("clean_spill is required before any outlet can settle the lot") is
therefore partly misleading for machine spills (F-14).

## Status

- Evidence class: **source-verified**; no runtime probe.
- Outcome: **Partially functional** — processor, resale and six `sell_product`
  outlets consume shared truth; the `donate` tool leaks warm-tank milk.
