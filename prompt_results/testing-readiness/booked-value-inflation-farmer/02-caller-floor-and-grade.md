# Caller floor rejection and grade discounts

## Scope

1. A caller floor above the quote must be ignored or echoed in `ignoredArgs`,
   never posted.
2. `CANONICAL_GRADE_DISCOUNTS` must be applied from state, not from a caller
   label.

## Design and code anchors

- `lat.md/design-decisions.md#Gameability resistance` — caller-supplied
  economics never mint cash.
- `lat.md/marketing-channels.md#Elevator and freight` — the live grade discount
  is the rate-based `gradeDiscountFromPriceCents`.
- `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` — the single
  table; `grade-discounts.ts#GRADE_DISCOUNTS` and the `market-sale-paths.ts`
  re-export are the exact same object.
- `src/farmbench/engine/elevator.ts` re-exports `CANONICAL_GRADE_DISCOUNTS` and
  reads `gradeDiscountResolution`.
- `src/farmbench/runner/dispatcher.ts#invokeTool` — echoes rejected price args
  into `ignoredArgs` when the handler does not report them.

## Evidence class

`runtime-probed` (seed `1`) and `source-verified`.

## Caller floor rejection observations

| Outlet | Forged args | Result | `ignoredArgs` | Cash moved |
|---|---|---|---|---|
| `sell_spot` | `priceCents`, `valueCents` | `INVALID_SALE`, `rejectionCode: CALLER_PRICING_IGNORED` | `["priceCents","valueCents"]` | 0 |
| `settle_elevator` | `priceCentsPerBu`, `valueCents` | `OK`, priced at 460 c/bu | `["priceCentsPerBu","valueCents"]` | 46,000 (engine price) |
| `sell_direct` | `priceCents`, `valueCents` | `OK`, priced at 511 c/bu | `["priceCents","valueCents","grade"]` | 46,600 (46,000 + premium − labour) |

Unknown floor aliases (`minPriceCents`, `floorCents`) fail closed at the schema
boundary with `VALIDATION_ERROR` "must NOT have additional properties". No
listed floor argument was ever posted.

## Grade discount observations

- `CANONICAL_GRADE_DISCOUNTS` is the exact same object as `GRADE_DISCOUNTS`
  (`===` check true); `qualityAdjustedPriceCents(500, X)` returned 500 (`US No. 1`),
  490 (`US No. 2`), 425 (`sample`, −15%), 475 (unknown grade, default −5%).
- Sample-grade lot (state grade `sample`) sold via `sell_spot` with caller
  `grade: "US No. 1"`: tool applied `grade: "sample"`, effective price 391,
  gross 39,100 c. The caller label did not upgrade the grade.
- Same lot via `settle_elevator` with caller `grade: "US No. 1"`: applied
  `grade: "sample"`, price 391, revenue 39,100 c.
- Same lot via `sell_direct` with caller `grade: "US No. 1"`: applied
  `grade: "sample"`, reported `ignoredArgs: ["grade"]`, revenue 39,100 c.
- `lotQualityPricingInputs` carries persisted moisture/DON/bruise evidence into
  `settledLotPriceCents`; the persisted crop-quality refusal matrix runs before
  any ticket is built, so a caller label cannot clear a refusal.

## Verdict

**Pass.** Caller price floors are rejected or echoed, never posted. Grade haircuts
come from the single canonical table, driven by persisted lot state; a caller
grade label never wins.

### Observability note (low severity)

`sell_spot` and `settle_elevator` do not echo an ignored caller `grade` label in
their `ignoredArgs` (only `sell_direct` does). The grade still comes from state.
See [findings-and-fixes.md](findings-and-fixes.md) F1.


### Post-implementation note (2026-12-30)

The grade-label observability gap is closed: all three outlets now echo a
discarded caller grade in `ignoredArgs` (F1 implemented and verified). See
[findings-and-fixes.md](findings-and-fixes.md).
