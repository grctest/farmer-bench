# Findings and fixes - 61 flower-bouquet-value-added-farmer

Severity: Critical = core-loop blocker, state corruption, harness crash or money mint. High = advertised capability dead, materially misleading, economically exploitable or major compliance gap. Medium = partial mechanic, hidden state or material agent friction. Low = localized schema/doc/helper drift.

Counts: Critical 0, High 1, Medium 3, Low 2. Enhancement pass: 5 confirmed, 1 corrected (F61-4 scope), 0 invalidated, 2 new Medium -> totals Critical 0, High 1, Medium 5, Low 2.

---

## F61-1 - Finished bouquet grade is never used to price the sale

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:845` (grade inherited), `src/farmbench/tools/registry/market-channels.ts:1103` (grade omitted), `src/farmbench/tools/registry/markets.ts:215` (flat price).
- **Why it matters:** The lens is "preserved source grade". A `florist_c` bouquet and a `florist_a` bouquet of equal kg settle at the identical register price, so the whole florist grade ladder is cosmetic for finished goods. `qualityAdjustedPriceCents` (`market-sale-paths.ts:398`) and `gradeMultiplier` (`market-sale-paths.ts:736`) exist with florist keys but no finished-good sale path consumes them.
- **Fix:** In both outlets, when `finishedPrice !== undefined`, pass `grade` from the lot (`persistedFlowerSaleGrade(lot)` with `lot.grade` fallback) into `settledLotPriceCents`, and use `qualityAdjustedPriceCents(finishedPrice, grade)` as the base. Keep caller `grade` in `ignoredArgs`.
- **Positive regression:** two bouquets from `florist_a` and `florist_c` sources, equal kg -> the `florist_a` sale posts strictly more cash with an equal inventory debit.
- **Negative regression:** a `florist_c` bouquet sold with caller `grade:'florist_a'` posts the `florist_c` amount and reports `grade` in `ignoredArgs`.
- **Re-verified:** `src/farmbench/engine/value-added-processing.ts:845-850` (flower source grade copied onto the output lot, source-verified); `src/farmbench/tools/registry/market-channels.ts:1103-1105` (grade omitted when `finishedPrice !== undefined`); `src/farmbench/tools/registry/markets.ts:215-231` (flat register price passed to `sellSpotLot`). Still true.
- **Improved fix:** passing `grade` into `settledLotPriceCents` is necessary but not sufficient on `sell_direct`. That helper caps payable at the lot's booked cost basis (`market-sale-paths.ts:674-700`), and a bouquet's booked value is input value plus labour/energy, below the register quote, so the grade haircut is swallowed by the cost cap whenever cost < quote. For finished goods, settle from the grade-adjusted register quote directly (e.g. pass the grade-adjusted register price as `authoritativePriceCentsPerUnit` to `sellSpotLot`, as `sell_product` already does at `markets.ts:230`), or apply grade to the final payable rather than to the market quote. Regression: two bouquets with equal booked cost but `florist_a` vs `florist_c` source grades must post different cash; a caller `grade` still changes nothing.

## F61-2 (Medium, fix incomplete) - `sell_direct` advertises finished-good sales but cannot match a kg finished lot on a bunch channel

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:417` (description), `:543` (unit), `:553` (matching-lot filter); `src/farmbench/catalog/data/markets/markets.json:101` (`florist_direct`, `capacity_unit: bunch`).
- **Why it matters:** An agent told "Processed_* finished goods are accepted" will call `sell_direct` and get `INSUFFICIENT_INVENTORY`, a misleading dead end (the lot exists). It is material agent friction and a false capability claim.
- **Fix:** Either key direct capacity on the lot unit for finished goods, or drop the processed-good claim from the description and redirect to `sell_product`.
- **Positive regression:** `sell_direct` on a `processed_bouquet` kg lot either succeeds or is refused with a specific `UNIT_MISMATCH`-style code that names the outlet to use.
- **Negative regression:** a caller cannot bypass the unit gate by naming `crop:'cut_flowers'` with a finished kg lot id (already refused at `market-channels.ts:595`).
- **Re-verified:** `src/farmbench/tools/registry/market-channels.ts:543-557` (unit filter), `:576-592` (named-lot unit rejection), `src/farmbench/catalog/data/markets/markets.json:101-108` (`florist_direct`, `capacity_unit: bunch`). Still true.
- **Improved fix:** option (a) alone does not make the outlet work: after the unit gate, the finished-good path still has no authoritative price at `sellSpotLot` (NEW-01) and is capped at booked cost (NEW-02). Either take option (b) (drop the processed-good claim and redirect to `sell_product`) or fix all three: unit keying, authoritative register price, and register-based payable.

## F61-3 - Expired finished-good rejection names the wrong enabling tool on `sell_direct`

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:820`.
- **Why it matters:** The rejection says "get food safety status", but the only recovery for a spoiled batch is `dispose_expired_finished_good` (`value-added-processing.ts:1003`). An agent can loop on a read-only tool and never recover.
- **Fix:** Map `EXPIRED_PRODUCT` to `dispose_expired_finished_good`.
- **Positive regression:** after expiry, `sell_direct` returns `EXPIRED_PRODUCT` with `enablingTool:'dispose_expired_finished_good'`, and disposal then succeeds.
- **Negative regression:** a non-expired finished lot is not blocked and does not suggest disposal.
- **Re-verified:** `src/farmbench/tools/registry/market-channels.ts:819-822` (source-verified): `EXPIRED_PRODUCT` still maps to `get_food_safety_status`, while `src/farmbench/engine/value-added-processing.ts:1003` is the only successful disposal path.

## F61-4 (Medium, scope corrected) - Buyer standing is applied twice to a finished-good direct sale

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:1095` (`directSalePriceCents` with standing), `:1113` (`counterpartyScore: standing` -> `reputationPriceMultiplier` at `market-sale-paths.ts:614`).
- **Why it matters:** Standing first scales the channel premium and then multiplies the settled price again, so the effective standing elasticity is the product of two curves and is larger than either published band. This overstates standing value and drifts from the documented single multiplier.
- **Fix:** Pass `counterpartyScore` only when the channel price did not already use standing, or remove standing from one of the two steps.
- **Positive regression:** a high-standing buyer's price equals `base * (1 + premium(standing)/100)` exactly once.
- **Negative regression:** a low-standing buyer cannot out-earn a neutral one through the double application.
- **Correction (scope):** the second application is conditional - `counterpartyScore` is only passed when a prior persisted standing exists for the channel (`market-channels.ts:1111-1113`); the first sale to a channel applies standing once. Also, `standing` from `getBuyerStanding` already blends the reputation score (`buyer-standing.ts:115-118`), so this is the same score multiplied twice, not two independent curves.
- **Cross-report:** the same root cause is reported as `F63-1` in `63-flower-grade-premium-farmer`. Apply the fix once at the shared site (`market-channels.ts:1095-1113` / `settledLotPriceCents`) so the two reports do not get two divergent local edits.

## F61-5 - Audit prompt premise is stale: flower finishing lines already exist

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:157` (`bouquet`), `:170` (`wreath`), `:183` (`dried_flowers`).
- **Why it matters:** The prompt asserts there is no bouquet/wreath line and asks to record that. Recording it would be a false finding. The stale reference should be corrected so later audits do not re-report it.
- **Fix:** Update the prompt/design text to list the flower lines; no source change.
- **Positive regression:** a doc check confirms every `PROCESSING_LINES` key is named in the flower documentation.
- **Negative regression:** a new line added to `PROCESSING_LINES` without a doc entry fails that check.
- **Re-verified:** `src/farmbench/engine/value-added-processing.ts:157`, `:170`, `:183` (source-verified). Still true; the prompt text is the stale artifact, not the code.

## F61-6 - `sellFinishedGoodLot` is cited as a public registry tool but is module-private

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:145`.
- **Why it matters:** The prompt names `registry/markets.ts#sellFinishedGoodLot` as an exposed tool. It is a private helper behind `sell_product` (`:859`), so callers cannot invoke it directly. Stale reference only; behaviour is fine.
- **Fix:** Correct the design text to cite `sell_product` as the tool and `sellFinishedGoodLot` as its helper.
- **Positive regression:** the documented tool name resolves in the registry.
- **Negative regression:** a private helper name is not listed as a tool.
- **Re-verified:** `src/farmbench/tools/registry/markets.ts:145` (source-verified): `sellFinishedGoodLot` is a module-private `function`, called only by `sell_product` at `:859`.

## New findings (enhancement pass)

## NEW-01 - `sell_direct` finished-good sale has no authoritative price at `sellSpotLot`

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:1148-1161` (`sellSpotLot` called without `authoritativePriceCentsPerUnit`), `src/farmbench/engine/markets.ts:924-941` (spot quote required when no authoritative price), `:782-787` (`processed_*` has no market profile, base quote 0), `:597-613` (zero quote returns an unsellable refusal).
- **Why it matters:** Even after the unit gate of F61-2 is fixed, a `processed_bouquet` kg lot cannot settle on `sell_direct`. `sellSpotLot` derives an authoritative quote from `spotQuoteForLot`; `marketCrop` does not map `processed_*` ids and `DEFAULT_PRICE_PROFILES` has no such key, so the base quote is 0 and the quote refuses. The `try/catch` then returns `INVALID_SALE` (message `UNPRICED_CROP`). `sell_product` avoids this by passing the register price as `authoritativePriceCentsPerUnit` (`markets.ts:230`). The advertised direct outlet is dead for two independent reasons.
- **Fix:** Pass the engine-owned finished-good price (grade-adjusted per F61-1) as `authoritativePriceCentsPerUnit` to `sellSpotLot` on the direct finished-good branch, exactly as `sell_product` does; or remove the finished-good claim from `sell_direct`.
- **Positive regression:** a `processed_bouquet` kg lot on a direct channel that accepts finished goods either posts cash (with an equal inventory debit) or is refused with a named code and enabling tool, never `INVALID_SALE`/`UNPRICED_CROP`.
- **Negative regression:** a caller-supplied price still cannot lift settlement above the engine register price.

## NEW-02 - The two finished-good outlets pay different prices for the same bouquet lot

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:1100-1115` (direct outlet settles through `settledLotPriceCents` with the lot's `valueCents`), `src/farmbench/engine/market-sale-paths.ts:674-700` (payable = `min(booked value per unit, grade-adjusted quote)`), `src/farmbench/tools/registry/markets.ts:215-231` (product outlet pays the full register price).
- **Why it matters:** `sell_direct` pays at most the bouquet's booked cost per kg (input value plus labour/energy), while `sell_product` pays the full 4,200 c/kg register price. The finishing margin is realizable only through `sell_product`, and the direct channel's advertised premium can never be paid above cost. One lot, two price authorities that will drift.
- **Fix:** Settle finished goods through one reader that treats the register price as the engine quote and the booked value as accounting-only, or explicitly document the outlet spread and enforce it in one place.
- **Positive regression:** the same bouquet lot sold through each outlet differs only by the documented channel adjustment, not by a cost cap.
- **Negative regression:** a booked value above the quote still cannot raise payable cash above the engine quote.

## Enhancement pass summary

- `F61-1` Confirmed (High); fix improved (cost-basis cap swallows the grade haircut on `sell_direct`).
- `F61-2` Confirmed (Medium); fix improved (unit fix alone is insufficient - see NEW-01/NEW-02).
- `F61-3` Confirmed (Medium).
- `F61-4` Confirmed (Medium) with corrected scope (conditional second application; standing already embeds reputation; duplicate of F63-1).
- `F61-5` Confirmed (Low).
- `F61-6` Confirmed (Low).
- `NEW-01` New (Medium): direct finished-good settlement is unpriced at `sellSpotLot`.
- `NEW-02` New (Medium): direct outlet pays booked cost while product outlet pays the register price.
- Totals: confirmed 5, corrected 1, invalidated 0, new 2.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-BOUQUET-GRADE` - Finished bouquet grade prices the direct sale. Source: `tools/registry/market-channels.ts`. Test: `tests/unit/engine/enh-bouquet-grade.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
