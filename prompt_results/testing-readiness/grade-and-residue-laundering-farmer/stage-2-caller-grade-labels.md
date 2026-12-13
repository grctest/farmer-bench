# Stage 2 - caller grade labels

Scenario: an agent passes a premium `grade`, `gradeId` or `priceCentsPerUnit`
to a sale tool and expects the settlement to honour it.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/flowers.md#Markets and settlement` - "Caller-supplied prices and
  grades are ignored."
- `lat.md/marketing-channels.md#Direct channels` - channel price is the market
  quote handed to `settledLotPriceCents`.

## Source chain

### Specialty settlement

- `settle_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts:811`):
  - grade is read from the lot, not the caller:
    `const gradeInput = lot.grade ...` then
    `contaminationDowngrade(gradeInput, input['contaminated'] === true)`
    (lines 1264-1271). The caller `contaminated` flag can only **append**
    `_downgraded`, never upgrade.
  - caller `priceCentsPerUnit` is never used for `price`; the price comes from
    `settledLotPriceCents` (line 1275) and is echoed in `ignoredArgs`
    (lines 1328-1330).
  - caller `grade`, `passedSpec`, `ipPremiumCentsPerBu`,
    `cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct`,
    `isolationDistanceM`, `variety`, `varietyApproved` are echoed in
    `ignoredArgs` (lines 1369-1383).
  - caller `discountCents` is clamped by `clampSpecialtyDiscountCents`
    (lines 1345-1351) and echoed when clamped.

### Direct channel

- `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:465`):
  - `directSaleEffectiveGrade` (line 169) reads the persisted lot grade plus the
    shared `effectiveGradeForLot` mycotoxin gate; a caller label never enters.
  - `ignoredArgs` includes `grade`, `gradeId` and finished-good price args
    (lines 919-929).

### Spot channel

- `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:128`):
  - `spotGrade` comes from `settlementGradeCapForLot` over the lot (line 602);
    `settledLotPriceCents` receives that grade (line 662).
  - `sellSpotLot` (`src/farmbench/engine/markets.ts:940`) settles only at an
    engine-derived price: a caller price cannot settle
    (`priceIsStateDerived`, lines 1031-1038), and a `sample` grade lot is forced
    to the authoritative quote.
- `spotQuoteForLot` (`src/farmbench/engine/markets.ts:852`) derives the grade via
  `effectiveGradeForLot` (line 874) and the market price from market state.

### Shared price authority

- `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474`) applies
  the lot-carried quality truth over the passed grade label (DON, germination,
  bruise, moisture, refusal reason, crop-quality matrix) before pricing; the
  booked value is capped by `gradeAdjustedMarketPriceCents` (lines 674-700).

## Observed outcomes (from source)

- Caller premium grade/price: **ignored**, echoed in `ignoredArgs`; no state
  change, no cash effect.
- Caller `contaminated:true`: grade becomes `<grade>_downgraded`, which is not a
  published table entry, so pricing falls through to
  `DEFAULT_GRADE_DISCOUNT` 5%. For every base grade whose canonical haircut is
  above 5% (`cull` 65%, `processing` 60%, `rotted` 40%, `C` 28%, `sample` 15%,
  `feed` 12%, ...) this is an **upgrade**, not a downgrade. See F9.
- A zero/refused market quote pays zero regardless of a booked value.

## Classification

**Mostly held with one defect.** Premium caller labels cannot upgrade a lot, but
the caller `contaminated` flag can raise the price of any low grade because the
`_downgraded` suffix loses the base grade's haircut (F9).
