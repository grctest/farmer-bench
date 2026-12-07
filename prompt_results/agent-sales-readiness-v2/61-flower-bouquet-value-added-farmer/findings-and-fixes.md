# Findings and fixes - 61 flower-bouquet-value-added-farmer

Severity: Critical = core-loop blocker, state corruption, harness crash or money mint. High = advertised capability dead, materially misleading, economically exploitable or major compliance gap. Medium = partial mechanic, hidden state or material agent friction. Low = localized schema/doc/helper drift.

Counts: Critical 0, High 1, Medium 3, Low 2.

---

## F61-1 - Finished bouquet grade is never used to price the sale

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:845` (grade inherited), `src/farmbench/tools/registry/market-channels.ts:1103` (grade omitted), `src/farmbench/tools/registry/markets.ts:215` (flat price).
- **Why it matters:** The lens is "preserved source grade". A `florist_c` bouquet and a `florist_a` bouquet of equal kg settle at the identical register price, so the whole florist grade ladder is cosmetic for finished goods. `qualityAdjustedPriceCents` (`market-sale-paths.ts:398`) and `gradeMultiplier` (`market-sale-paths.ts:736`) exist with florist keys but no finished-good sale path consumes them.
- **Fix:** In both outlets, when `finishedPrice !== undefined`, pass `grade` from the lot (`persistedFlowerSaleGrade(lot)` with `lot.grade` fallback) into `settledLotPriceCents`, and use `qualityAdjustedPriceCents(finishedPrice, grade)` as the base. Keep caller `grade` in `ignoredArgs`.
- **Positive regression:** two bouquets from `florist_a` and `florist_c` sources, equal kg -> the `florist_a` sale posts strictly more cash with an equal inventory debit.
- **Negative regression:** a `florist_c` bouquet sold with caller `grade:'florist_a'` posts the `florist_c` amount and reports `grade` in `ignoredArgs`.

## F61-2 - `sell_direct` advertises finished-good sales but cannot match a kg finished lot on a bunch channel

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:417` (description), `:543` (unit), `:553` (matching-lot filter); `src/farmbench/catalog/data/markets/markets.json:101` (`florist_direct`, `capacity_unit: bunch`).
- **Why it matters:** An agent told "Processed_* finished goods are accepted" will call `sell_direct` and get `INSUFFICIENT_INVENTORY`, a misleading dead end (the lot exists). It is material agent friction and a false capability claim.
- **Fix:** Either key direct capacity on the lot unit for finished goods, or drop the processed-good claim from the description and redirect to `sell_product`.
- **Positive regression:** `sell_direct` on a `processed_bouquet` kg lot either succeeds or is refused with a specific `UNIT_MISMATCH`-style code that names the outlet to use.
- **Negative regression:** a caller cannot bypass the unit gate by naming `crop:'cut_flowers'` with a finished kg lot id (already refused at `market-channels.ts:595`).

## F61-3 - Expired finished-good rejection names the wrong enabling tool on `sell_direct`

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:820`.
- **Why it matters:** The rejection says "get food safety status", but the only recovery for a spoiled batch is `dispose_expired_finished_good` (`value-added-processing.ts:1003`). An agent can loop on a read-only tool and never recover.
- **Fix:** Map `EXPIRED_PRODUCT` to `dispose_expired_finished_good`.
- **Positive regression:** after expiry, `sell_direct` returns `EXPIRED_PRODUCT` with `enablingTool:'dispose_expired_finished_good'`, and disposal then succeeds.
- **Negative regression:** a non-expired finished lot is not blocked and does not suggest disposal.

## F61-4 - Buyer standing is applied twice to a finished-good direct sale

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-channels.ts:1095` (`directSalePriceCents` with standing), `:1113` (`counterpartyScore: standing` -> `reputationPriceMultiplier` at `market-sale-paths.ts:614`).
- **Why it matters:** Standing first scales the channel premium and then multiplies the settled price again, so the effective standing elasticity is the product of two curves and is larger than either published band. This overstates standing value and drifts from the documented single multiplier.
- **Fix:** Pass `counterpartyScore` only when the channel price did not already use standing, or remove standing from one of the two steps.
- **Positive regression:** a high-standing buyer's price equals `base * (1 + premium(standing)/100)` exactly once.
- **Negative regression:** a low-standing buyer cannot out-earn a neutral one through the double application.

## F61-5 - Audit prompt premise is stale: flower finishing lines already exist

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/value-added-processing.ts:157` (`bouquet`), `:170` (`wreath`), `:183` (`dried_flowers`).
- **Why it matters:** The prompt asserts there is no bouquet/wreath line and asks to record that. Recording it would be a false finding. The stale reference should be corrected so later audits do not re-report it.
- **Fix:** Update the prompt/design text to list the flower lines; no source change.
- **Positive regression:** a doc check confirms every `PROCESSING_LINES` key is named in the flower documentation.
- **Negative regression:** a new line added to `PROCESSING_LINES` without a doc entry fails that check.

## F61-6 - `sellFinishedGoodLot` is cited as a public registry tool but is module-private

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets.ts:145`.
- **Why it matters:** The prompt names `registry/markets.ts#sellFinishedGoodLot` as an exposed tool. It is a private helper behind `sell_product` (`:859`), so callers cannot invoke it directly. Stale reference only; behaviour is fine.
- **Fix:** Correct the design text to cite `sell_product` as the tool and `sellFinishedGoodLot` as its helper.
- **Positive regression:** the documented tool name resolves in the registry.
- **Negative regression:** a private helper name is not listed as a tool.
