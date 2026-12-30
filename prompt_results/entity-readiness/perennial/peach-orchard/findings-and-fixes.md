# Findings and fixes — peach orchard block

Re-derived from the current tree on 2026-12-29 for
`prompts/plan-prompt/perennial-03-peach-orchard.md`.

Method: static source verification. Evidence class `source-verified` only;
no runtime probe was executed. Every finding names an exact file/symbol fix and
a positive and negative regression scenario.

| ID | Severity | Title |
|---|---|---|
| F-01 | High | Canonical 40-acre opening cannot fund a peach block; `INSUFFICIENT_FUNDS` hides the shortfall |
| F-02 | Medium | `sample`-grade fruit gate bypassed through `process_harvest_lot` → `sell_perennial_fruit` |
| F-03 | Low | `paybackYears` omits juvenile years and annual care cost |
| F-04 | Low | Same-year establish → remove refunds 100% of capital |
| F-05 | Low | Removal preview `navBasisCents` uses gross basis instead of carried NAV |
| F-06 | Low | `sell_perennial_fruit` generated schema does not require `lotId` |

---

## F-01 (High) — Canonical opening cannot fund a 40-acre peach block, and the refusal does not disclose the shortfall

**Evidence.**

- The standard opening state has one 40-acre field (`F-001`) and
  10,000,000 ¢ cash: `src/farmbench/engine/scenario.ts:714-724` (one field,
  `acres: 40`) and `:80,766` (`STARTING_CASH_CENTS = 10_000_000`).
- `PERENNIAL_PROFILES.peach.establishmentCostCentsPerAcre = 1_500_000`
  (`perennial-blocks.ts:155`). `establishBlock` costs
  `max(1, round(acres × 1,500,000 × costFactor))`
  (`perennial-blocks.ts:278-290`) = 60,000,000 ¢ (open_center) to
  70,800,000 ¢ (pergola) for 40 acres.
- `establishBlock` refuses at `perennial-blocks.ts:436-438`
  (`INSUFFICIENT_FUNDS`), and the tool handler returns only
  `{ fieldId, cropId }` (`tools/registry/perennial-blocks.ts:231-233`).
- The opening lease is leased, so there is no owned-land equity in the
  borrowing base (`lender.ts:341-368`); operating-line headroom is
  5,000,000 ¢ (`scenario.ts:81`).

**Impact.** On the canonical standard scenario an agent cannot establish a
peach block without first raising ~50M ¢ (or the scenario changing); the
capability is therefore unreachable as a day-1 action, and the error body does
not say how much is missing or what tool to call.

**Fix.**

- Engine/tool: add a shortfall envelope to the refusal. In
  `src/farmbench/tools/registry/perennial-blocks.ts` (`establish_perennial_block`
  invoke, lines 227-233), compute `requiredCents` from
  `perennialBlockValueCents` and `availableCents = state.finance.cashCents`,
  return them with `enablingTool: 'request_credit'` (and mention
  `borrow_operating_line`).
- Scenario or product: add an establishment-cost-aware disclosure on
  `get_perennial_profiles` (e.g. `minimumFieldAcresForOpeningCash`) or publish a
  smaller / affordable perennial field in the opening scenario so the advertised
  loop is reachable on the default run.

**Regression scenarios.**

- Positive: a state with `cashCents >= 60_000_000` establishes a 40-acre peach
  block and posts the `equipment` / `cash` ledger exactly once; a state with
  10,000,000 ¢ returns `INSUFFICIENT_FUNDS` with `requiredCents: 60000000`,
  `availableCents: 10000000`, and `enablingTool: 'request_credit'`, with
  `state` unchanged.
- Negative: no refusal path mints cash, a lot, a structure or a second ledger
  entry; `get_perennial_profiles` never quotes a cost below the formula.

---

## F-02 (Medium) — `sample`-grade fruit gate bypassed through post-harvest processing

**Evidence.**

- `FRUIT_REFUSED_GRADES = ['sample']` (`perennial-blocks.ts:294`).
- `processHarvestLot` (`src/farmbench/engine/postharvest.ts:508-700`) accepts a
  `lb` peach lot (`lotQuantityKg`, `:230-268`), sets
  `grade = flowerLot ? ... : postharvestProduceGrade(lot, profile.grade)`
  (`:668-670`), which returns the line grade `'A'` when no storage-loss / bruise
  / chill stamp exists (`postharvestProduceGrade`, `:108-125`), and raises
  `valueCents` by `profile.valuePremiumPct` (10–22%: `POSTHARVEST_LINES`,
  `:47-104`; `processedValue`, `:636-642`).
- `sellPerennialFruitLot` (`perennial-blocks.ts:1124-1254`) then sees
  `productId === 'peach'` (still perennial), `grade === 'A'` (not in
  `FRUIT_REFUSED_GRADES`) and `fruitSaleBasis === undefined`
  (`isFruitInstantSaleBasis` returns true for undefined, `:322-327`), and
  settles the lot at its boosted value.

**Impact.** The documented contract "fruit grades refused at every outlet; only
a paid disposal clears them" does not hold: a refused lot can be re-graded and
sold at the same fruit outlet after a post-harvest pass. The economic gain is
small and the pass costs labour/energy/capital, so this is not a free-cash mint,
but it is a real gate bypass and a compliance reversal of a stated invariant.

**Fix.**

- In `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, refuse any
  `isPerennialCropId(lot.productId)` lot whose persisted
  `preProcessingGrade` (or a new `sourceGrade` stamp) is in
  `FRUIT_REFUSED_GRADES`, regardless of the current grade; and/or reject a
  post-harvest line on `isPerennialCropId` lots in
  `src/farmbench/engine/postharvest.ts#processHarvestLot` (before minting the
  graded lot).
- Keep the disposal authority as the single exit
  (`disposePerennialFruitLot`).

**Regression scenarios.**

- Positive: a harvested peach lot with `qualityFactor < 0.70` (grade `sample`)
  is refused with `QUALITY_REFUSED`; after `process_harvest_lot` it is still
  refused at `sell_perennial_fruit`, and only `disposePerennialFruitLot`
  (or an equivalent donated/forced-sale disposal) removes it for the 2,500 ¢
  `losses` debit.
- Negative: a US No. 1 / US No. 2 lot flows through the post-harvest line and
  still settles at `sell_perennial_fruit`; processing cost/energy is charged and
  no grade or price key from the caller changes the outcome.

---

## F-03 (Low) — `paybackYears` omits juvenile years and annual care cost

**Evidence.**

- `perennialBlockView` computes `bearingGrossRevenueCentsPerAcre =
  yield × price = 750,000` and `paybackYears = ceil(1,500,000 / 750,000) = 2`
  (`perennial-blocks.ts:1725-1739`), with `paybackBeyondHorizon = paybackYears >
  horizonYears`.
- The same view exposes `yearsToBearing` (2 at establishment) and the profile's
  `pruneCostCentsPerAcre` (22,000) and `thinCostCentsPerAcre` (30,000), but the
  payback number does not include them.

**Impact.** An agent reading `paybackYears = 2` may think payback is in two
years; the real break-even (first harvest in year 3, care 52,000 ¢/acre/yr) is
about five crop years from establishment. The horizon flag is still honestly
`true`, so this is a readability / framing defect rather than a settlement bug.

**Fix.** In `src/farmbench/engine/perennial-blocks.ts#perennialBlockView`,
either rename the field to `bearingYearsToRepayGross` or compute
`paybackYears = (bearingAgeYears - 1) + ceil(establishment / (gross - care))`
and expose the care-cost basis alongside it.

**Regression scenarios.**

- Positive: a new peach block reports a payback of at least `yearsToBearing + 1`
  and discloses the annual care cost; a fully-grown bearing block reports the
  remaining gross-only payback.
- Negative: `paybackBeyondHorizon` stays `true` for every three-year-bearing crop
  at establishment, and no farming arithmetic silently reduces the establishment
  cost.

---

## F-04 (Low) — Same-year establish → remove refunds the full establishment cost

**Evidence.**

- `removeBlock` (`perennial-blocks.ts:1383-1389`) computes
  `sameYearRemovalChargeCents = establishedYearIndex === clock.yearIndex &&
  harvestedThisYear ? carriedSalvageCents : 0`.
- For peach, a harvest in the establishment year is impossible
  (`harvestBlock` age gate, `:976-983`), so the charge is always 0 and
  `removeBlock` credits `carriedSalvageCents` in full (`:1415-1433`).

**Impact.** Establish + remove in the same year is a 100% refund (only owner
hours are consumed). It mints no cash and yields no fruit, so it is not
exploitable for profit; it does let an agent park/unwind capital at par without
any friction.

**Fix.** Either apply a small non-refundable establishment/removal charge in
`removeBlock` whenever `establishedYearIndex === clock.yearIndex`, or document
explicitly in `lat.md/crops.md` that a same-year unwind is at par. Do not change
the multi-year salvage basis.

**Regression scenarios.**

- Positive: establishing and removing a peach block in the same year yields no
  net cash gain or loss beyond the documented rule; the structure is gone and
  `lastPerennialRemovalYearIndex` blocks a re-establish that year.
- Negative: removing a block after a bearing-year harvest still cannot refund
  establishment capital (the existing same-year harvest charge applies); no
  ledger line is posted twice.

---

## F-05 (Low) — Removal preview `navBasisCents` does not match carried NAV for damaged blocks

**Evidence.**

- `removeBlock` (`:1373-1378`) and `perennialBlockRemovalPreview` (`:1804-1810`)
  set `navBasisCents = structure.fullResaleValueCents ?? structure.resaleValueCents`.
- `computeNav` carries `structureNavBasisCents` (the same full basis) **plus**
  the negative `environmentalQualityBreakdown.structureConditionCents`
  (`scoring.ts:464-485`, `:600-605`, `:884-895`), i.e. the net carried value is
  `resaleValueCents` after any storm damage, not the gross basis.
- `removalHaircutCents = max(0, navBasisCents - salvageValueCents)` therefore
  reports the storm difference as a removal haircut.

**Impact.** Cosmetic/read-out mismatch only; the cash and structure removal
still settle at the correct `resaleValueCents`. It can mis-rank the block in a
capital decision readout.

**Fix.** In `perennialBlockRemovalPreview` and the `removeBlock` response, set
`navBasisCents` to the same net value `computeNav` carries (reuse the scoring
helpers rather than re-reading `fullResaleValueCents`).

**Regression scenarios.**

- Positive: for an undamaged block, preview removal haircut is 0 and
  `navBasisCents === salvageValueCents`; for a storm-damaged block membership
  equals the `structures` bucket contribution and the forecast haircut is 0
  beyond `navBasis − salvage`.
- Negative: removal still credits exactly `salvageValueCents` once and never
  reads `fullResaleValueCents` as a cash amount.

---

## F-06 (Low) — `sell_perennial_fruit` has no required-argument declaration

**Evidence.**

- `tools/registry/perennial-blocks.ts:452-469` declares no `inputSchema` and the
  tool is not in `REQUIRED_TOOL_ARGS` (`registry.ts:600-628`).
- Its generated schema (`fallbackInputSchema`, `registry.ts:100-110`) does
  include `lotId` / `lot_id` (via description word match + common keys) but
  leaves them optional.

**Impact.** An empty call reaches the handler and returns `NO_SUCH_LOT` instead
of the boundary-level `VALIDATION_ERROR`. Low friction only.

**Fix.** Add `sell_perennial_fruit: [['lotId', 'lot_id', 'inventoryLotId']]` to
`REQUIRED_TOOL_ARGS` in `src/farmbench/tools/registry.ts` (around line 610) or
declare a small hand-written `inputSchema`.

**Regression scenarios.**

- Positive: calling `sell_perennial_fruit` with no lot argument returns
  `VALIDATION_ERROR` naming `lotId`; calling with `lotId` or `lot_id` reaches
  the handler.
- Negative: a valid lot id is not double-consumed; malformed ids still return
  `NO_SUCH_LOT`.

---

## Previously reported items confirmed resolved (not re-opened)

- `recordBlockYield` clamps the stored score to `<= 1`
  (`perennial-blocks.ts:658-660`) and the `record_block_yield` tool validates a
  finite 0..1 score (`registry/perennial-blocks.ts:483-496`).
- `establish_perennial_block` accepts the `crop_id` alias
  (`registry/perennial-blocks.ts:206-211`) and the owner-hour disclosure
  publishes `enforced: false` when the wellbeing seam is absent
  (`registry/perennial-blocks.ts:89-102`).
- Tender-crop frost exposure is published through `FROST_TENDER_CROPS` and
  `frostHarvestGateForField` (`water-rights.ts`, `water-operations.ts:863`).

## No documentation defect on the "age-based salvage" claim

The prompt asked the audit to flag a documented-but-false claim that salvage is
age-based. A full search of the current `lat.md/`, `src/`, and root docs found
no such claim: the `remove_perennial_block` description explicitly says
"(no age adjustment)" (`registry/perennial-blocks.ts:540`), and
`perennialBlockValueCents`/`removeBlock` contain no age term. No defect is
recorded in this pass; the claim is historical only.
