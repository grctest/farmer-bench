# Stage 5 - Sale resolution: `resolveCertificationSale`

**Question:** trace `resolveCertificationSale`; is the premium actually paid through the
public tool surface?

## What the design docs promise

`lat.md/compliance-trade.md#Certifications`: crop, livestock and specialty sale paths all
resolve through the same `resolveCertificationSale`, so a suspended claim cannot be paid by
switching channel. `lat.md/marketing-channels.md` (whole page) says every path prices from
engine state and caller price marks are ignored.

## What the code does

`src/farmbench/engine/certifications.ts#resolveCertificationSale:1039-1223`:

1. Collects active, in-force claims covering the crop (`:1061-1084`), applying the
   livestock-processor outlet rule and the `local_csa` outlet match.
2. Computes `eligiblePremiumPct` (`:1114-1131`) and the paid `premiumPct` with
   `requireRecords: true` (`:1132-1150`).
3. For every active claim with incomplete records, draws `certificationAuditFires`
   (`:1154-1168`); a fired draw suspends the application and records a `certification_fraud`
   violation (`:1169-1180`), then settles the fine (`:1205-1211`).
4. Zeroes the premium for the sale if any draw fired (`paidPct = fraudCaught ? 0 : premiumPct`,
   `:1181`), emits a `CERTIFICATION_PREMIUM_WITHHELD` notice with the reason and enabling
   tool (`:1189-1204`), and returns `state`, `premiumPct`, `fraudCaught`,
   `suspendedApplicationIds`, `recordsIncompleteApplicationIds`, `premiumWithheldReason`,
   `saleUnits`, `enrolledAcres` and `prorationBasis`.

Each caller multiplies the returned rate into its settled price and passes the result into
`sellSpotLot` (or the specialty/processor posting), which posts cash. For example
`sell_spot` computes `baseEffectivePrice = round(settledPricing.priceCentsPerUnit * (1 +
certificationPremiumPct / 100))` at `markets-tool-sell-spot.ts:691-697` and settles it at
`:757-785`; the elevator prints the premium as its own ticket line
(`logistics.ts:1877-1889`).

## Caller-supplied prices

Rejected or echoed as ignored at every traced outlet:

- `sell_spot`: override price marks are stripped (`markets-tool-sell-spot.ts:102`,
  `:258`, `ignoredArgs` `:859-864`).
- `settle_elevator`: `priceCentsPerBu` / `basisCentsPerBu` / `premiumCentsPerBu` are echoed in
  `ignoredArgs` (`logistics.ts:1590-1594`, `:2108-2112`).
- `settle_specialty_contract`: "caller price marks are never used"
  (`markets-specialty.ts:893-895`).
- `sell_direct`: `IGNORED_SALE_PRICE_ARGS` (`market-channels.ts:926-931`).
- `sell_product`: `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:206`, `:519`).
- `sell_forage`: "Caller-supplied prices are ignored" (`markets.ts:705`).

## What works

- One engine authority across all seven outlets, suspended claims excluded, records required
  for the paid rate, caller prices ignored, and the withheld reason + enabling tool returned.
- A failed audit on the sale path really zeroes this sale's premium and persists the
  suspension for later sales (see stage 6).

## What is broken

- Proration (F-01) collapses the rate, and the sale result only prints `certificationPremiumPct`
  when it is positive, so a normal sale shows no certification line at all.
- Outlet matching applies only to `local_csa`; a boolean outlet would unlock every claim
  (F-08).
- The premium is keyed only to the crop id, not to the lot's field/planting provenance
  (implicit in `:1066-1084`; see the digest note K18), so a lot grown outside the enrolled
  acres earns the enrolled premium.
- The audit re-rolls per sale day (F-02) and a later refusal discards its suspension (F-16).

## Fix

Fix the proration basis, apply outlet matching for every scoped definition, thread lot
provenance into the decision, and share one audit marker with the Night path.
