# Stage 5 — Failed lot

The agent needs a failed gate to produce a genuinely worse sale — a discount or rejection, not a warning. The discount itself is real and reaches cash: `failedLotPriceCents` subtracts the published 40¢/bu and `identityPreservedSettlementCents` pays that amount when `passedSpec` is false. The cosmetic part is the documented contamination downgrade: it relabels the response grade but never changes the lot or the pricing input.

## What works

- `FAILED_LOT_DISCOUNT_CENTS_PER_BU = 40` (`src/farmbench/engine/specialty-contracts.ts:144`) is the live default of `failedLotPriceCents(commodityPriceCentsPerBu, discountCentsPerBu = FAILED_LOT_DISCOUNT_CENTS_PER_BU)` (`:147-161`), which returns `max(0, round(commodity − discount))`.
- `identityPreservedSettlementCents` uses that failed-lot price on the false branch (`specialty-contracts.ts:190`), and `markets-specialty.ts:817-820` pays `ipSettlementCents` unchanged when persisted gates are used and `passedSpec === false` — so a gated failing lot is discounted by 40¢/bu in **cash**, not just in response data. `tests/unit/tools/wave-b-premiums.test.ts:155-174` asserts the failed IP lot's cash payout is strictly lower than the passing one.
- Malting has a parallel, independent failure path: a claim missing protein/moisture/germination returns `MALTING_SPEC_REQUIRED` with zero settlement (`markets-specialty.ts:843-887`), and an out-of-spec claim settles at `max(1, price − MALTING_FEED_DISCOUNT_CENTS_PER_BU)` below the contract price (`:905-947`; `market-sale-paths.ts:195-196`). Caller `feedPriceCentsPerBu`/`maltingPriceCentsPerBu` marks are ignored (`:888-904`).
- A saved-trait-seed lot is refused outright with `PLANTING_BLOCKED` and, when state-derived, a 50,000¢ licence fine posted to `losses`/`cash` (`markets-specialty.ts:545-580`; `specialty-contracts.ts:194,212-221,396-423`).

## What is broken or missing for an AI agent

- **F-05 — `contaminationDowngrade` is notice-only.** `const grade = contaminationDowngrade(gradeInput, input['contaminated'] === true)` (`markets-specialty.ts:735-740`) produces e.g. `grade_1_downgraded`, but the pricing call uses `grade: lot.grade ?? gradeInput` (`:773`), not the downgraded `grade`. The relabelled value only appears in the tool response (`data.grade` at `:877,965`). [[lat.md/compliance-trade#Specialty contracts and identity preservation]] documents the helper as "relabels a failed lot", but no lot state and no price is changed. A caller can flag `contaminated:true` and still receive the graded, premium-bearing price.
- The failed-lot discount is reached only through `passedSpec === false`. Because of F-01, an unbound lot can declare `passedSpec:true` and escape the discount entirely, so "failed lot" is a caller choice in that path.
- `FAILED_LOT_DISCOUNT_CENTS_PER_BU` is a flat constant, not catalogue-driven or buyer-specific; [[lat.md/catalog-domains#Schema and validation]] describes every price as catalog-backed, but `specialty-contracts.ts:144` pins it in code (as does `MAX_IP_PREMIUM_CENTS_PER_BU` at `market-sale-paths.ts:197`).
- `cleanoutMet`/`offTypeMet` are echoed in failed-settlement data (`markets-specialty.ts:879-880,939-940,969-970`) but the authoritative decision uses `gates.allMet` (`:710-711`); the per-gate fields are advisory, which is fine only if the agent can see them before the sale (stage 1, F-03).

## How to fix

- Use the downgraded grade in `settledLotPriceCents` (`grade: grade` at `markets-specialty.ts:773`) and persist it on the lot via `withLotIdentity`/an inventory patch so the relabel reaches `qualityAdjustedPriceCents` (`market-sale-paths.ts:61-69`, `GRADE_DISCOUNTS` at `:22-37`) and NAV.
- Make `passedSpec` state-derived only (F-01) and add a seeded assertion that a gate failure lowers `payableCents` by at least `quantity × FAILED_LOT_DISCOUNT_CENTS_PER_BU` relative to the conforming arm.
- Move the failed discount and IP premium cap into the catalog with a `SOURCE_REGISTER` entry, so [[lat.md/validity#Calibration and performance]] can band-check them ([[lat.md/validity-evidence#Baselines]]).

## Evidence

Source-verified: `specialty-contracts.ts:144,147-161,190,194,212-221,396-423`; `markets-specialty.ts:545-580,735-740,773,817-820,843-947,965`; `market-sale-paths.ts:22-37,61-69,195-196`; `tests/unit/tools/wave-b-premiums.test.ts:155-174`. Probe limitation: F-12. [[lat.md/marketing-channels#Specialty contracts]] [[lat.md/enterprise-economics#Chains and sale paths]]
