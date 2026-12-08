# Findings and fixes - 21 wool / fish / carcass grading

Ranked Critical / High / Medium / Low. None are Critical or High: every named grade seam has
a live caller and the settlement path is a real ledger posting.

## F21-1 (Medium -> Low) - Wool price authority is split between lot value and catalog price

- **Severity:** Low (was Medium)
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/animal-enterprises.ts:31` (`WOOL_CENTS_PER_LB`),
  `src/farmbench/engine/animal-enterprises.ts:285-289`,
  `src/farmbench/tools/registry/animal-care.ts:633-638`,
  `src/farmbench/tools/livestock/registry-livestock-sales.ts:1102-1109`, `:1403`
- **Why it matters:** `WOOL_CENTS_PER_LB` stamps the wool lot's book value at shearing, but the
  wool cash payment is derived from the catalog `base_price`, not from that lot value. If the
  catalog wool price differs from 113 c/lb, the documented rate never governs cash and the
  agent sees a NAV/cash divergence it cannot explain. Grade still reaches cash via the lot
  quality multiplier.
- **Re-verified:** `src/farmbench/engine/animal-enterprises.ts:285-289` and
  `src/farmbench/tools/registry/animal-care.ts:633-638` still stamp the lot from the constant;
  `src/farmbench/tools/livestock/registry-livestock-sales.ts:1102-1109` still prices cash from
  the catalog row (source-verified).
- **Correction (severity Medium -> Low):** the catalog wool row was read this pass:
  `src/farmbench/catalog/data/products/livestock.json:83-89` has
  `base_price.amount_cents = 113`, i.e. it agrees with `WOOL_CENTS_PER_LB` today. The split is
  a latent drift risk, not a current NAV/cash divergence, so Low (localized constant/helper
  drift) is the honest grade. The original verification note that catalog rows were unread is
  now resolved for wool.
- **Fix:** either price the wool sale from the lot's settled `valueCents` (as fish does with
  `settledLotPriceCents`), or load the catalog wool row from the same constant and assert
  equality at bundle assembly. Valid as written, but this collides with every other outlet
  that re-derives a settlement price (synthesis `02-cross-report-conflicts.md` §5): prefer the
  single canonical lot-settlement price reader rather than a wool-only change.
- **Positive regression:** wool lot sheared with grade A settles at the same cents/lb the lot
  was valued at (revenue == book value x quantity when no market move).
- **Negative regression:** a catalog wool price deliberately set 10% away from 113 must fail
  catalog load (or change the settlement) rather than silently diverge from the lot value.

## F21-2 (Medium -> Low) - Processor acceptance price multiplier is dropped at the markets outlet

- **Severity:** Low (was Medium)
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/livestock-processing.ts:1014-1016` (produces
  `priceMultiplier`), `src/farmbench/tools/registry/markets.ts:1636-1648` (only `accepted` and
  `reasons` consumed), `src/farmbench/tools/registry/markets.ts:1712-1727` (payout).
  Contrast `src/farmbench/tools/livestock/registry-livestock-depth.ts:765` which does consume it.
- **Why it matters:** the weight penalty and the acceptance-level welfare factor are computed
  and discarded at the main processor outlet. An under/over-weight load is accepted but not
  docked through this seam (transport welfare is applied separately), so the published
  acceptance price is misleading.
- **Re-verified:** `src/farmbench/engine/livestock-processing.ts:1015-1019` still returns
  `priceMultiplier`; `src/farmbench/tools/registry/markets.ts:1712-1719` still settles on
  `transportOutcome.payoutMultiplier * processorStanding.priceMultiplier`; the acceptance
  multiplier is only echoed in the result at `markets.ts:1860-1866` (source-verified).
- **[INVALIDATED] "An under/over-weight load is accepted but not docked":** under/over-weight
  pushes reasons `underweight`/`overweight` (`livestock-processing.ts:976-977`), so
  `accepted === false` and the delivery is refused at `markets.ts:1649-1662`. The weight
  penalty at `livestock-processing.ts:1000-1011` is therefore unreachable for any accepted
  load.
- **Correction (severity Medium -> Low):** the welfare premium in `priceMultiplier` is
  `welfarePremiumMultiplier(welfareScore) - 1` (`livestock-processing.ts:1014`), and the
  markets payout already applies that same premium once through
  `processorTransportSettlement` (`livestock-processing.ts:1136-1141`, used at
  `markets.ts:1692-1698`). Applying `deliveryAcceptance.priceMultiplier` on top would
  double-count welfare, not add a missing dock. What remains is an echo-only result field.
- **Fix:** the original fix ("multiply `settledPayoutCents` by
  `deliveryAcceptance.priceMultiplier`") is a **Wrong target** - it would double-apply the
  welfare premium.
  **Improved fix:** split `DeliveryAcceptanceResult.priceMultiplier` into `welfarePremium` and
  `weightPenalty` (or drop it entirely and expose `weightPenalty` only). Outlets that already
  price welfare through `processorTransportSettlement` must apply only `weightPenalty`; the
  depth tool's division at `registry-livestock-depth.ts:765` becomes an explicit
  weight-penalty read. Add a contract test that the processor payout equals
  base x transport x standing exactly once.
- **Positive regression:** an accepted in-range load pays the same cents before and after the
  change; an over-weight load is refused before any head is removed.
- **Negative regression:** no outlet applies the welfare premium twice (payout must not drop
  by a squared welfare factor when welfare is high).

## F21-3 - Fish grade uses a separate multiplier table

- **Severity:** Low
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/animal-enterprises.ts:108-112` (`FISH_GRADE_MULTIPLIER`),
  used at `:1370` and `:1627` vs `src/farmbench/engine/market-sale-paths.ts:725-733`
  (`GRADE_MULTIPLIERS`).
- **Why it matters:** docs/prompt describe one shared grade table. Two tables can drift so the
  same letter grade prices differently between fish and other animal products.
- **Re-verified:** `animal-enterprises.ts:1370` (harvest) and `:1627` (sale) still read the
  fish table; the split is explicitly documented as intentional in the sale comment at
  `animal-enterprises.ts:1619-1622` (source-verified). The original `:1367` citation was the
  start of the value expression, not the table read; `:1370` is exact.
- **Fix:** document the intentional split in `lat.md`, or derive the fish table from the
  canonical grade discounts with an explicit fish-specific adjustment. Valid as written; the
  in-code comment is not agent-visible documentation.
- **Positive regression:** a fish lot graded `A` prices at the documented neutral-or-better multiplier.
- **Negative regression:** an unknown fish grade falls back to neutral (1), never above the clamp.

## F21-4 - No dressing-yield or wool-grade readout before sale

- **Severity:** Low
- **Evidence:** source-verified (absence)
- **Where:** `src/farmbench/engine/observe.ts` (no `dressing` or wool-specific grade view);
  dressing shares inline at `src/farmbench/tools/registry/markets.ts:1576-1594`.
- **Why it matters:** the agent cannot observe expected dressing yield or the wool lot grade
  through `buildObservation`, so it cannot compare lots before committing a sale.
- **Re-verified:** a repo-wide grep for `dressing` in `src/farmbench` returns only payout-basis
  strings (`markets.ts:1581,1586,1594`) and a depth book-value helper comment
  (`registry-livestock-depth.ts:139`); no observation field exists. Wool appears in
  `observe.ts` only through the generic inventory list (source-verified absence).
- **Fix:** publish `dressingYieldPct` per species in the animal-sale opportunity and include the
  stamped wool lot grade in the inventory view. Valid as written.
- **Positive regression:** observation shows the same dressing share the payout later uses.
- **Negative regression:** a caller-supplied dressing value is ignored/rejected, never priced.

## New findings (enhancement pass)

## NEW-01 - Wool yield has two authorities: 8 lb/head vs 3.5 kg/head

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/livestock-husbandry.ts:1798`
  (`WOOL_LB_PER_SHEEP_SHEARING = 8`), `:1839-1848` (`shearingYield`), consumed by
  `src/farmbench/tools/registry/animal-care.ts:633-638` (`manage_livestock` shear) and
  `src/farmbench/engine/livestock-depth.ts:454` (daily enterprise output); versus
  `src/farmbench/engine/animal-enterprises.ts:30` (`WOOL_KG_PER_HEAD = 3.5`), `:285`
  (`quantityLb = round(head * 3.5 / KG_PER_LB)`), consumed by the `shear_wool` tool at
  `src/farmbench/tools/registry/crop-animal-expansion.ts:448-470`.
- **Why it matters:** the same flock yields 8 lb/head through `manage_livestock action:shear`
  but only ~7.72 lb/head (3.5 kg) through `shear_wool`; both stamp the same
  `WOOL-<year>-<herdId>` lot id shape and both set `woolLastShearYearIndex`, so the first tool
  used silently determines the clip and blocks the other for the year. Inventory value, NAV
  and later wool cash all depend on which public tool the agent picked.
- **Fix:** make `livestock-husbandry.ts` the single wool-yield owner; have `shearWool` call
  `shearingYield(herd.head)` instead of `WOOL_KG_PER_HEAD`, delete the duplicate constant (or
  derive it from `WOOL_LB_PER_SHEEP_SHEARING`), and have both tools share one lot-creation
  helper.
- **Positive regression:** for one sheep herd, `shear_wool` and `manage_livestock` shear yield
  identical quantity, value and grade, and a second shear in the same year is refused.
- **Negative regression:** no third wool-yield constant appears; daily enterprise output
  (`livestock-depth.ts:454`) still uses the single owner.

## NEW-02 - C-grade fish lots are stranded: the sole outlet refuses them and the lot cannot be regraded

- **Severity:** Medium
- **Evidence:** source-verified
- **Where:** `src/farmbench/engine/animal-enterprises.ts:1558-1571`
  (`fishLotConsumptionBlock` returns `UNSOUND_LOT` for `lot.grade === 'C'`), `:1573-1574`
  (`sellFish` is the "sole lawful fish outlet"), `:1608-1610` (sale refuses on that block),
  `:386-392` (`fishGrade`), `:1356-1365` (harvest stamps `C` for low health or immature ponds);
  `src/farmbench/engine/observe-alerts.ts:2219-2223` (alert says grade C is refused at every
  fish outlet and points at pond recovery).
- **Why it matters:** the lot grade is frozen at harvest. Once a C-grade lot exists, pond
  health recovery cannot regrade it, `sellFish` refuses it, and no fish-specific disposal or
  processing outlet exists (a repo grep finds `productId === 'fish'` only in `sellFish`,
  `lender.ts:839` and the harvest path; the generic disposal tool only accepts spoiled
  post-harvest graded lots, `postharvest.ts:745-768`). The C branch of the sale multiplier
  (`animal-enterprises.ts:1627`, 0.85) can never reach cash, and an agent that harvests a
  pond before `FISH_GROWTH_DAYS / 2` is left with unsaleable inventory.
- **Fix:** decide the intended C-lot lifecycle and implement it: either allow C lots at
  `sellFish` with the existing 0.85 multiplier plus a food-safety dock, or add a named
  disposal/processing tool for refused fish lots, or refuse harvest (not just sale) while the
  pond grade is C so the lot is never created. Keep the food-safety gate authoritative for
  dead/contaminated lots.
- **Positive regression:** a C lot either settles at a documented discounted price or is
  removable by a named tool; an A/B lot's price is unchanged.
- **Negative regression:** dead fish (`grade 'dead'`) and food-safety-held lots remain refused;
  pond-health recovery still cannot be used to launder a contaminated lot.

## Enhancement pass summary

| ID | Disposition | Severity |
|---|---|---|
| F21-1 | Corrected (severity Medium -> Low; catalog wool price verified at 113 c/lb) | Low |
| F21-2 | Corrected (severity Medium -> Low; weight-penalty claim invalidated; original fix wrong target) | Low |
| F21-3 | Confirmed (line citation corrected to `:1370`; split documented in code) | Low |
| F21-4 | Confirmed (absence re-verified across `src/farmbench`) | Low |
| NEW-01 | New - split wool-yield authority | Medium |
| NEW-02 | New - C-grade fish lots stranded | Medium |

Counts: 2 confirmed, 2 corrected, 0 invalidated, 2 new. No Critical/High finding survives.
