# 40 - Findings and fixes

Severity rubric as in the audit brief.

---

## F40-01 - Caller `malting: true` selects the malting settlement branch without a contract (High)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/markets-specialty.ts:1410-1413`
  ```ts
  const wantsMalting =
    contractKind === 'malting_barley' ||
    contractKind === 'barley' ||
    input['malting'] === true;
  ```
  followed by `:1450-1577`.
- Why it matters: `contractKind` is itself a caller argument (`:1044-1049`), and `malting: true` is a caller flag. Neither requires a signed malting contract. If the lot is graded `malting` and the persisted harvest report is in spec, settlement pays `price + MALTING_PREMIUM_CENTS_PER_BU` (150c/bu) instead of the ordinary commodity/IP amount. The signed-contract path (`sign_specialty_contract` with `malting_barley`) exists but is not required. This is a caller-selected economic branch, so it is exploitable whenever the agent can produce an in-spec malting-grade lot.
- Exact fix: derive `wantsMalting` only from a signed contract's `programmeId` (resolved by id), or require `contract !== undefined && contract.programmeId === 'malting_barley'`. Never read `malting` or `contractKind` for branch selection; echo them in `ignoredArgs`.
- Regression scenarios:
  - Positive: a signed `malting_barley` contract with an in-spec lot pays `price + 150c/bu`.
  - Negative: the same lot with `malting: true` and no contract settles at the ordinary specialty/commodity amount, and the flag is reported as ignored.

---

## F40-02 - Malting spec logic is duplicated and one result is unused (Medium)

- Evidence class: **source-verified**
- Symbols:
  - `src/farmbench/engine/crop-quality.ts:1888-1937` (`maltingBarleyQuality`, returns `accepted`, `grade`, `valueFactor`, `reason`)
  - `src/farmbench/engine/specialty-contracts.ts:461-514` (`maltingContractClaimStatus`, returns `missingSpec`, `specsMet`, `reason`)
  - `src/farmbench/tools/registry/markets-specialty.ts:1450-1543` (settlement reads the claim, not `valueFactor`)
- Why it matters: two functions independently encode the same 9-12.5% protein band, 13.5% moisture limit and 95% germination floor with separate reasons. `maltingBarleyQuality.valueFactor` (a protein-optimized 0.95-1.08 factor) is computed but never used by settlement, which pays flat ±constants. A future edit to one band can silently diverge from the other, and the agent sees a quality factor that does not affect cash.
- Exact fix: make `maltingContractClaimStatus` delegate to `maltingBarleyQuality` (or share one spec table), and either consume `valueFactor` in settlement or stop returning it.
- Regression scenarios:
  - Positive: protein 11%, moisture 12%, germination 97% gives `specsMet: true` and `accepted: true` from both functions.
  - Negative: protein 13% gives `specsMet: false` and `accepted: false` from both.

---

## F40-03 - Premium authority is duplicated between two modules (Low)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/market-sale-paths.ts:713-714` (`MALTING_PREMIUM_CENTS_PER_BU = 150`, `MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40`) and `src/farmbench/engine/specialty-contracts.ts:745` (`malting_barley.premiumCentsPerBu: 150`).
- Why it matters: the programme table's 150 is used for signing/identity premium, while the malting branch uses the market-sale-paths constant. They agree today but are independent authorities.
- Exact fix: have the programme table reference the market-sale-paths constants (or vice versa) so one edit changes both.
- Regression scenarios:
  - Positive: changing the premium changes both the signed premium and the malting settlement.
  - Negative: an unknown programme still returns 0 rather than a default premium.

---

## F40-04 - Quality schedule publishes the malting premium but not the feed discount (Low)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/quotes.ts:350-403`, specifically `:376` (`maltingPremiumCentsPerBu` only).
- Why it matters: the agent cannot see the out-of-spec fallback from the read tool, so it cannot price the downside of a failed claim before selling.
- Exact fix: add `maltingFeedDiscountCentsPerBu`, the spec bands and the claim-status reason to `get_quality_schedule`.
- Regression scenarios:
  - Positive: the read publishes both 150 and 40.
  - Negative: an unknown crop still returns the canonical defaults.

---

## F40-05 - Malting result reports the commodity amount as `settlementCents` (Low)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/tools/registry/markets-specialty.ts:1557` (`settlementCents: amount`) inside the malting branch whose actual posted figure is `maltingSettlementCents` (`:1537-1543`, `:1555`).
- Why it matters: the data payload's headline settlement field disagrees with the cash that posts. An agent reconciling its cash from the tool result will be off by the premium/discount.
- Exact fix: set `settlementCents: maltingSettlementCents` and keep `commodityAmountCents: amount` separately.
- Regression scenarios:
  - Positive: `settlementCents` equals the posted cash for both in-spec and out-of-spec lots.
  - Negative: a zero-quantity request is still rejected before posting.

---

## F40-06 - Malting quality memory is only partially observable (Low)

- Evidence class: **source-verified**
- Symbols: `src/farmbench/engine/crop-operations.ts:607` (protein stamped from nitrogen at harvest), `src/farmbench/engine/state/foundation-seams.ts:255-265` (protein inputs persist across split fertilize passes), `src/farmbench/engine/crop-quality.ts:1584` (stored germination below 95 regrades malting to feed), `src/farmbench/engine/observe-views.ts:844` (protein exposed in a quality slice).
- Why it matters: quality does carry forward from prior nitrogen/timing and from storage, but the agent cannot see the history that produced it - only current protein/germination fields and the resulting grade. The prompt's stage 6 asks for observable carry-forward.
- Exact fix: publish last-season protein/germination and the nitrogen/timing inputs that produced them on the field/lot status, or at least a "why this grade" reason.
- Regression scenarios:
  - Positive: a lot stored past the germination decline window regrades to feed and the reason is visible.
  - Negative: a fresh in-spec lot keeps malting grade.
