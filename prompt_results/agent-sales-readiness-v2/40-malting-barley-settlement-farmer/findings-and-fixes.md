# Findings and fixes — malting barley settlement

Verdict **READY-WITH-GAPS**: the settlement pays spec-dependent cash, but the two malting outlets apply different spec checks.

## F1 [Medium] Elevator outlet trusts the lot grade instead of the spec report

- **Where:** `src/farmbench/tools/registry/logistics.ts:1822-1848` versus
  `src/farmbench/tools/registry/markets-specialty.ts:1490-1545`.
- **Why:** the elevator's `specsMet` checks only `grade === 'malting'`, Fusarium and DON; protein,
  moisture and germination are re-checked only at the specialty outlet via
  `maltingContractClaimStatus`. The same lot can pay the premium at one outlet and feed at the other.
- **Fix:** extract one `maltingSettlementForLot(lot)` and call it from both handlers.
- **Evidence:** source-verified.

## F2 [Medium] Premium is flat inside the protein band

- **Where:** `src/farmbench/tools/registry/logistics.ts:1834-1837`;
  `markets-specialty.ts` malting branch; `maltingBarleyQuality` `valueFactor`
  (`crop-quality.ts:1971-1977`).
- **Why:** the quality factor priced at harvest is not used at settlement, so 9.1% and 12.4% protein pay the same 150 c/bu.
- **Fix:** scale the premium by the bounded value factor.
- **Evidence:** source-verified.

## F3 [Low] Missing spec is a refusal at one outlet and a feed fallback at the other

- **Where:** `markets-specialty.ts:1440-1485` (`MALTING_SPEC_REQUIRED`) vs
  `logistics.ts:1822-1840` (feed price).
- **Why:** `maltingContractClaimStatus.missingSpec` is only consulted at the specialty outlet.
- **Fix:** share the claim gate and make the fallback explicit and identical.
- **Evidence:** source-verified.

## F4 [Low] No protein projection before harvest

- **Where:** `src/farmbench/engine/crop-completion-harvest.ts:975-1010`; field `proteinInputs`.
- **Why:** the agent cannot see the projected protein or band position when choosing nitrogen.
- **Fix:** publish the projection at fertilize time.
- **Evidence:** source-verified.

## F5 [Low] No multi-year rotation memory

- **Where:** field `proteinInputs` (per-season); no prior-crop term in `maltingBarleyQuality`.
- **Why:** the prompt asks whether quality carries forward; it only carries within a season.
- **Fix:** add a prior-year protein/rotation term if rotation effects are intended.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `maltingBarleyQuality` is computed from real state (N-derived protein, harvest moisture, seed germination, DON/Fusarium) and stamps the lot grade.
- **source-verified** `MALTING_PREMIUM_CENTS_PER_BU` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU` are consumed by both settlement calls.
- **source-verified** `maltingBarleySettlementCents` pays the contract price in spec and the discounted feed price out of spec, with a per-unit clamped discount.
- **source-verified** `maltingContractClaimStatus` is live at the specialty outlet and returns a readable reason.
- **source-verified** In-spec and out-of-spec lots settle at materially different cash.
