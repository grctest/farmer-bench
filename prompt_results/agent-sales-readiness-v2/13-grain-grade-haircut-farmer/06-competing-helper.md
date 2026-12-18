# Stage 6 — Competing helper

**Question:** prove whether the second grade helper is dead code; record its live-caller
chain or its absence.

## What the design docs say

- `lat.md/enterprise-economics.md#Chains and sale paths` (lines 39–41) names
  `market-sale-paths.ts#qualityAdjustedPriceCents` as the grade adjustment on the sale
  path and `#settledLotPriceCents` as the payable-price authority.
- `lat.md/marketing-channels.md#Elevator and freight` (line 77) says the live grade
  discount is the rate-based `#gradeDiscountFromPriceCents` and the elevator table
  helper is a legacy lookup. The two statements are about different outlets and are both
  partly true (below).

## What the code shows

`grep` over `src/` for each symbol (definitions excluded):

| Helper | In-src callers | Does the result reach cash? |
|---|---|---|
| `market-sale-paths.ts#qualityAdjustedPriceCents` | `market-sale-paths.ts` line 572 (inside `settledLotPriceCents`), `marketing-contracts.ts` line 1275 (forward delivery → `sellSpotLot`), `tools/registry/markets.ts` line 207 (finished flower goods) | **Yes** — `settledLotPriceCents` is called by `spotQuoteForLot` (`markets.ts` line 874) which `sellSpotLot` consults (`markets.ts` lines 1014–1039), and directly by the sell tools (stage 4/5) |
| `market-sale-paths.ts#gradeDiscountFromPriceCents` | `tools/registry/logistics.ts` line 1895 only | **No** — returned as `canonicalGradeHaircutCents` display data (line 2121); the ticket uses the residual `gradeHaircutCents` |
| `market-sale-paths.ts#GRADE_DISCOUNTS` | `market-sale-paths.ts` line 380 (rate lookup), `crop-zones.ts` lines 1176/1354/1382, `crop-quality.ts` lines 942/2722–2723, `flower-enterprise.ts` line 950, `elevator.ts` line 323, `quotes.ts` lines 390–391 | **Yes** — the rate feeds `qualityAdjustedPriceCents` on the settlement path |

So the second helper is **not dead code**: it has exactly one live caller. But that caller
is a display field, not a payment calculation. Its alias `gradeDiscountCents` is also
exported from the public API.

## What works

- No duplicated canonical table: `grade-discounts.ts` owns the values and every other
  module forwards the same object (`market-sale-paths.ts` line 367, `elevator.ts` line
  319).
- Both helpers read the same rates.

## What is broken or missing for an AI agent

- **The "second helper" is live-but-advisory (Low).** The docs sentence that the live
  grade discount is `gradeDiscountFromPriceCents` is not true of payment: its only result
  is printed. The payment haircut is the per-unit helper. An agent or auditor reading the
  docs could believe the ticket line is the authority.
- **Public name collision (Low, F6).** `elevator.ts#gradeDiscountCents` is
  `gradeDiscountTableCents` and returns a **rate**; `market-sale-paths.ts#gradeDiscountCents`
  is `gradeDiscountFromPriceCents` and returns **cents**. Probe of the public barrel:
  `gradeDiscountCents('US No. 2')` → `0.02`, while
  `market-sale-paths.gradeDiscountCents('US No. 2', 500, 1000)` → `10000`. One exported
  name, two units. `gradeDiscountTableCents` also has "Cents" in its name while returning a
  fraction (its live caller is `drying.ts#gradeValueRetention`, line 763).
- **Frozen derivative of an unfrozen table (Low, F7).** `GRADE_MULTIPLIERS`
  (`market-sale-paths.ts` lines 729–737) is `Object.freeze`d and computed once at module
  load from `GRADE_DISCOUNTS`, which is a plain (typed-readonly, not frozen) object
  (`grade-discounts.ts` line 15). Any runtime mutation of the table desynchronises the
  multiplier table from the rate helpers.

## How to fix

- Rename `gradeDiscountTableCents` → `gradeDiscountRate` and the elevator alias
  `gradeDiscountCents` → `gradeDiscountRateCents`-free name; keep one `gradeDiscountCents`
  export (the cents one), or drop the alias.
- Correct `lat.md/marketing-channels.md` line 77 to say the ticket's `grade_discount` is a
  residual and the payable haircut is applied through `settledLotPriceCents`.
- `Object.freeze(GRADE_DISCOUNTS)` in `grade-discounts.ts` (or compute `GRADE_MULTIPLIERS`
  lazily) so a derived table cannot drift from its source.

## Evidence

Source-verified: caller grep over `src/farmbench` for the three symbols;
`engine/grade-discounts.ts#GRADE_DISCOUNTS`, `engine/market-sale-paths.ts#GRADE_MULTIPLIERS`,
`#gradeMultiplier`, `engine/elevator.ts#gradeDiscountTableCents`,
`engine/drying.ts#gradeValueRetention`, `tools/registry/logistics.ts` (`settle_elevator`).
Helper-probe: public barrel `gradeDiscountCents('US No. 2') = 0.02` vs
`market-sale-paths.gradeDiscountCents('US No. 2', 500, 1000) = 10000`.
Docs: `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`.
