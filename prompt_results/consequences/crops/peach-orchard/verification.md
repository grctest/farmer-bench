# Verification — peach orchard

## Evidence identity

Seed `1`, ruleset `standard` (contract label; current source pins the sole ruleset `realism_v1`),
observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365 days (730 for multi-year/bearing/removal claims), `realism_v1` where weather seams
matter. Opening: canonical `standard`, field `F-001` (40 ac), 10,000,000¢ cash, 5,000,000¢ operating
line. Runtime **not re-probed**: no tests, lint, typecheck, `lat check`, full checks, probe or
provider were run.

## Source-derived checks

1. **Profile facts [source-verified].** `PERENNIAL_PROFILES.peach`
   (`src/farmbench/engine/perennial-blocks.ts`): label Peach orchard, `chillHours: 800`,
   `dormantStartDay: 350`, `dormantEndDay: 60`, `thinStartDay: 90`, `thinEndDay: 150`,
   `bearingAgeYears: 3`, `biennialStrength: 0.12`, `targetCropLoadPct: 60`,
   `establishmentCostCentsPerAcre: 1_500_000`, `pruneCostCentsPerAcre: 22_000`,
   `thinCostCentsPerAcre: 30_000`, `yieldLbPerAcreAtBearing: 15_000`, `priceCentsPerLb: 50`.
2. **Identity [source-verified].** `isPerennialCropId('peach')` is true; `peach` is absent from
   `CROP_IDS` (`src/farmbench/catalog/schemas.ts`, 17 ids); `blockStructureId('F-001') === 'PERENNIAL-F-001'`.
3. **Establishment cost [source-verified].** `perennialBlockValueCents = max(1, round(acres × 1,500,000 × costFactor))`:
   40 ac → 60,000,000¢ (open_center ×1), 63,000,000¢ (vertical_shoot ×1.05), 70,800,000¢ (pergola ×1.18),
   55,200,000¢ (spur_pruned ×0.92). `establishBlock` refuses below that with `INSUFFICIENT_FUNDS`;
   opening cash is 10,000,000¢ and the line 5,000,000¢.
4. **Bearing timing [source-verified].** `age = yearIndex − establishedYearIndex + 1`; `NOT_BEARING`
   while `age < 3`. Year index at absolute day `d` is `floor(d/365)`; a 365-day horizon ends at
   `yearIndex 1` (age 2, no bearing); a 730-day horizon reaches `yearIndex 2` at absolute day 730
   (`year2 day1`, age 3) on its final playable day. A full bearing season needs a third crop year.
5. **Factor arithmetic [source-verified].** `0.25 + age/4.5` = 0.472/0.694/0.917/1.139/1.361 for ages
   1–5; penalties ×0.85 prune, ×(1−min(0.25,(load−60)×0.005)) overload, ×(1−min(0.5,injury/100)) frost,
   ×(0.85+health×0.15) disease, ×0.88 biennial, ×0.97–1.0 noise; clamp 0.6–1.2, rounded to 3 decimals.
6. **Lot arithmetic [source-verified].** `quantityLb = max(1, round(40 × 15,000 × factor × trainingYieldFactor))`;
   grade US No. 1 ≥ 0.85, US No. 2 ≥ 0.7, else sample; grade factors 1 / 0.85 / 0.65;
   `valueCents = round(quantityLb × 50 × gradeFactor)`. At factor 0.917: 550,200 lb, 27,510,000¢.
7. **Care costs [source-verified].** 40 ac prune = 880,000¢; thin = 1,200,000¢; owner hours 4/2/2/3/2
   for establish/prune/thin/harvest/remove; cap `OWNER_OPERATOR_BANDS.maxHoursPerDay = 12`
   (`catalog/data/labour/labour.json`).
8. **Frost authority [source-verified].** `FROST_CROP_HARDINESS_C.peach = -2` (`engine/weather.ts`);
   `FROST_HARDINESS_PROVISIONAL_CROP_IDS` includes `peach` (`engine/water-rights.ts`);
   `blockWinterInjuryPctForCold` uses 25 injury points per °C below hardiness, clamped 1–100, drags
   `perennialBlockFactor` by `1 − min(0.5, injury/100)`, and is cleared by a paid prune.
9. **Sale/refusal [source-verified].** `FRUIT_REFUSED_GRADES = ['sample']`; `sellPerennialFruitLot`
   refuses flower lots, unknown/non-perennial/empty lots, relabelled instant-sale lots, refused grades
   and pledged lots (`SALE_REQUIRES_LIEN_RELEASE`), and settles `lot.valueCents`.
10. **Disposal [source-verified].** `disposePerennialFruitLot` removes the lot and posts 2,500¢ to
   `losses`/`cash`; it is reached from donation (`community.ts`), processing
    (`value-added-processing.ts`) and forced sale (`market-channels.ts`) for refused perennial fruit.
11. **Structure wear and NAV [source-verified].** `structuresWearNight` lowers condition by 0.5 every
    30th day and recomputes resale from the full basis; `computeNav` prices `fullResaleValueCents
    ?? resaleValueCents` and books the condition write-down into `environmentalQuality`, so net
    structure NAV equals resale. `removeBlock` salvages `structure.resaleValueCents` (zero in an
    establishment-year harvest) and refuses a pledged structure through `lienSaleGuard`.

## Caller/liveness checks

| Symbol | Live caller(s) found | Verdict |
|---|---|---|
| `establishBlock`/`pruneBlock`/`thinFruit`/`harvestBlock`/`sellPerennialFruitLot`/`removeBlock`/`recordBlockYield` | `src/farmbench/tools/registry/perennial-blocks.ts` | live |
| `perennialBlockAlerts` | `observe-views.ts` fan-in; `get_perennial_status` count | live |
| `perennialBlockView` | `observe-alerts.ts` field projection; `observability.ts#getFieldStatus` | live |
| `perennialQualityFactorForField` | `observability.ts#getFieldStatus` | live |
| `winterInjuryStampedField` | `agronomy.ts` Night field pass | live |
| `orchardReplantSuccessorPressure` | `establishBlock` | live (but starved of input, P4) |
| `recordBlockDiseasePressure` | **none** | dead consequence (P4) |
| `recordBlockSkippedYear` | **none** | dead consequence (P8) |
| `frostHarvestGateForField` | **none** | dead gate (P3) |
| `disposePerennialFruitLot` | donation, processing, forced sale | live (no lien check, P6) |
| `structuresWearNight` | `finance-system.ts#createFinanceSystem` | live |

## Authorized probe evidence

**None.** No probe was authorized for this audit. No dispatcher call, state hash or NAV figure was
recorded at runtime. The arithmetic above is source-derived and proves timing and valuation gaps; it
does not prove that any dispatcher path succeeds.

## Replay and year-boundary assertions (to run only if a probe is later authorized)

1. Establish on a funded fixture, advance 365 days: `harvest_perennial_block` returns `NOT_BEARING`
   with `yearsToBearing` disclosed; block, prune/thin stamps, `yieldHistory` and structure
   condition/resale are unchanged by the rollover.
2. Advance 730 days: on the final day `harvest_perennial_block` succeeds once and `sell_perennial_fruit`
   posts once; a retry returns `ALREADY_HARVESTED`/`NO_SUCH_LOT`.
3. Prune on day 355, then on day 10 of the next year: the second call is refused as the same dormant
   season (`lastPruneSeasonStartYear`).
4. Skip a bearing year with no harvest and no later harvest: assert whether a skipped marker exists
   (current source: none, P8).
5. Append four advisory `record_block_yield` calls after one real harvest: assert the real entry is
   retained (current source: it can be evicted, P7).
6. Pledge a fruit lot, then donate/dispose it: assert the current bypass (P6) and, after the fix, the
   `SALE_REQUIRES_LIEN_RELEASE` refusal.
7. Harvest a sample-grade lot, then read NAV: assert the current unsaleable value is carried (P2) and,
   after the fix, is zero.
8. Repeat at seeds 2 and 3 and at 730 days for determinism; the expected result is identical hashes and
   no harness fault.

## Explicit non-re-probed statements

- No dispatcher success is asserted for any peach call.
- No NAV, cash or lot figure is a runtime result; every figure is source-derived arithmetic.
- Seeds 2/3, 730-day runs, replay and the year-boundary assertions above were **not executed**.
- The prior audit in this folder was consulted as historical context only; none of its claims was
  treated as current truth, and one (skipped marker persistence) was corrected against source.
