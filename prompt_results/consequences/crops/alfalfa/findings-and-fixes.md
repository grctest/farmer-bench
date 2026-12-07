# Findings and fixes — alfalfa

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

## Resolved since prior audit
No prior alfalfa consequence report existed under `prompt_results/` in this workspace, so there are no old findings to resolve or carry.

## Open findings

### A-01 — Perennial stand value is not on the scored NAV path (Medium)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/crop-valuation.ts:75` (`perennialStandValueCents`) has a single caller, `src/farmbench/engine/realism/zone-nav.ts:60`.
- **Why it matters:** the prompt requires stand-age decline to reduce stand value in NAV. In the standard ruleset the helper is not called, so `alfalfaStandAgeFactor` decay may not reduce scored NAV even though it reduces harvested yield.
- **Exact fix:** call `perennialStandValueCents` from `engine/scoring.ts#computeNav` (or the standard zone NAV builder) so the stand is an asset in every ruleset, or document that stand value is realism-only in `lat.md/crops.md`.
- **Positive regression:** 730-day run with a declining alfalfa stand → assert NAV includes a positive, declining stand value in `standard`.
- **Negative regression:** field with no stand → NAV unchanged and helper returns 0.

### A-02 — Buyer-outlet parity for sample/wet lots not proven (Low)
- **Evidence class:** source-verified partially (open).
- **Location:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `specialty-contracts.ts:979` (`premium_alfalfa`).
- **Why it matters:** a `sample` or wet-baled lot must earn less at `processor`, `feed_mill` and `coop_contract`. The shared quote path suggests yes, but each outlet was not individually re-traced.
- **Exact fix:** add a settlement-level assertion that all three outlets read `persistedFlowerSaleGrade`-analogue persisted hay grade and moisture.
- **Positive regression:** sample lot → each outlet price ≤ sound lot price.
- **Negative regression:** sound lot → contract price with the premium programme.

## Non-findings
- Establishment pricing, rain-damage derivation, stand-age floor, combustion bound and rotation credit are implemented; no defect found.
