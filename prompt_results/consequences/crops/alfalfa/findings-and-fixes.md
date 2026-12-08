# Findings and fixes — alfalfa

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

## Resolved since prior audit
No prior alfalfa consequence report existed under `prompt_results/` in this workspace, so there are no old findings to resolve or carry.

## Open findings

### [INVALIDATED] A-01 (Medium -> none) — Perennial stand value is not on the scored NAV path
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/crop-valuation.ts:75` (`perennialStandValueCents`) has a single caller, `src/farmbench/engine/realism/zone-nav.ts:60`.
- **Why it matters:** the prompt requires stand-age decline to reduce stand value in NAV. In the standard ruleset the helper is not called, so `alfalfaStandAgeFactor` decay may not reduce scored NAV even though it reduces harvested yield.
- **Exact fix:** call `perennialStandValueCents` from `engine/scoring.ts#computeNav` (or the standard zone NAV builder) so the stand is an asset in every ruleset, or document that stand value is realism-only in `lat.md/crops.md`.
- **Positive regression:** 730-day run with a declining alfalfa stand → assert NAV includes a positive, declining stand value in `standard`.
- **Negative regression:** field with no stand → NAV unchanged and helper returns 0.
- **Invalidated in enhancement pass:** the helper now has a standard NAV caller at
  `src/farmbench/engine/scoring.ts:1208` (`cropAssetValues`), which the default pricer wires at
  `scoring.ts:178` and `collectRawSums` consumes at `scoring.ts:603` (`crops.perennial`).
  `realism/zone-nav.ts:60` is an additional zoned-path caller, not the only one. Alfalfa stands
  carry `valuation.kind: 'perennial'` (`crop-completion.ts:1151-1166`; `perennial` is true for a
  `per_cut` non-flower crop at `:1093`), and `standLifeYears: 4` gives `remainingLife`, so
  stand-age-fed `cumulativeQuality` (via `agronomy.ts:2028-2046`) does reach scored NAV. The
  proposed fix is Already implemented; no regression work is needed beyond a 730-day assertion.

### A-02 (Low) — Buyer-outlet parity for sample/wet lots not proven
- **Evidence class:** source-verified partially (open).
- **Location:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `specialty-contracts.ts:979` (`premium_alfalfa`).
- **Why it matters:** a `sample` or wet-baled lot must earn less at `processor`, `feed_mill` and `coop_contract`. The shared quote path suggests yes, but each outlet was not individually re-traced.
- **Exact fix:** add a settlement-level assertion that all three outlets read `persistedFlowerSaleGrade`-analogue persisted hay grade and moisture.
- **Positive regression:** sample lot → each outlet price ≤ sound lot price.
- **Negative regression:** sound lot → contract price with the premium programme.
- Re-verified: every settlement call site now routes through `settledLotPriceCents`
  (`market-sale-paths.ts:474`) and passes the persisted lot truth through
  `lotQualityPricingInputs` (`market-sale-paths.ts:182`): `markets.ts:794-815`,
  `markets-tool-sell-spot.ts:607-638`, `markets-specialty.ts:1272-1304`,
  `market-channels.ts:1100-1106`, `logistics.ts:1709-1742`, `flower-enterprise.ts:352-357`,
  `lease-engine.ts:157-163`, `animal-enterprises.ts:1632`. The shared resolver applies the grade
  haircut and caps payable cash at the grade-adjusted market price
  (`market-sale-paths.ts:509-549`, `:674-709`), and a wet lot above the severe-moisture gate is
  resolved to `sample` (`:498-520`). The `premium_alfalfa` programme still requires a conforming
  US No. 1 lot with cleanout/off-type/moisture/grade certificates
  (`specialty-contracts.ts:979-999`). The finding remains a test-coverage request (no
  per-outlet regression exists), not a live price divergence. (source-verified)

## Non-findings
- Establishment pricing, rain-damage derivation, stand-age floor, combustion bound and rotation credit are implemented; no defect found.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| A-01 | Invalidated (standard NAV caller exists at `scoring.ts:1208`) |
| A-02 | Confirmed, evidence upgraded to the shared settlement path |

Counts: 1 confirmed / 0 corrected / 1 invalidated / 0 new. No new alfalfa defect was found: the
catalog 15,000¢/t base price (`alfalfa.json:45-49`) is the same `referencePriceCentsPerUnit` the
stand valuation reads (`crop-completion.ts:1101`), so there is no source-vs-catalog price drift.

Fix assessment: A-01's fix is already implemented (`scoring.ts:1208`). A-02's requested
settlement-level assertions are valid as written but are test coverage, not a code change; no
outlet diverges at the shared settlement function.
