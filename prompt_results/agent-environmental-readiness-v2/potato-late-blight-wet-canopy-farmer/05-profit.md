# Stage 5 — Profit

**Question.** Does a blight year settle a worse price once, with a fixed-seed counterfactual
showing the protected field earns more?

## What works (source-verified)

- A blight year reaches the lot and the ledger exactly once through canonical paths:
  blight pressure → `potatoBlightQuality` → `cumulativeQuality`/biological yield →
  `harvestQualityOverlay` value factor and grade → `settledValueFactor`
  (`crop-completion-harvest.ts:1367-1372`) → `valueCentsPerUnit` and lot `valueCents`
  (`:1465-1469`) → sale at `src/farmbench/engine/market-system.ts#createMarketSystem` /
  `markets.ts#sellSpotLot` with grade discounts from `src/farmbench/engine/grade-discounts.ts`.
  Potato-specific outlet refusal/discount is published in
  `crop-quality.ts#POTATO_GRADE_OUTLET_ROWS` / `#potatoOutletGradeDecision` (`:2413-2429`) and
  read by sale overlays (`:2453-2530`).
- `market-system.ts` does not re-derive a blight price: it advances prices, stores lots and posts
  realized losses; root-weight lots are explicitly skipped there because
  `advanceStoredCropQuality` is the single Night shrink writer (`market-system.ts:602-614, 718-746`).
  So there is no second, competing price settlement for the blight loss.
- The protectant is a genuine cost: a fungicide work order charges cash, machine hours and
  operator time, and its efficacy is bounded by the `potato_late_blight` profile
  (`treatmentCostCentsPerAcre: 4200`, `treatmentEfficacy: 0.7`, `pests.ts:427-441`). The economic
  comparison (`pests.ts#pestTreatmentDecision`, `#pestLossBand`, `#pestSettlementEconomics`) is a
  real, published calculation, not a notice — it is surfaced through
  `field-work-advisory.ts#pestEpidemiologyAdvice`.
- **design-intent:** `lat.md/scoring.md` and root `README.md` define one NAV score with holding and
  liquidation marks; `lat.md/validity-evidence.md#Counterfactual lens harness` defines the
  fixed-seed paired-lens contract.

## Gaps (source-verified / committed-artifact)

- **No paired blight counterfactual.** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  (`:1613-1624`) and the persona/fixed-seed lens tables contain no `potato`, `blight`,
  `sprayed` or `unsprayed` lens (searched the file: only a `coordinated`/`sprayed` pair at `:972`
  in an unrelated family). There is therefore no committed-artifact demonstrating, at a fixed
  seed, that a protected potato field out-earns an unprotected one in NAV. This confirms the
  prompt's `[Medium-High]` caveat that "no paired lens exists".
- Because sprays do not lower persisted pressure (Stage 3), even if a lens were added it would
  only capture the harvest timing/value-factor benefit plus the separate general-disease channel;
  it would not demonstrate a pressure-driven yield recovery. The economic story is therefore
  incomplete rather than merely unmeasured.
- A single seed's weather decides pressure (`agronomy.ts:1541-1553`); a paired lens must hold the
  wet window fixed across arms or the comparison is weather noise.

## Fix

- `src/farmbench/runner/lifecycle-drivers-environmental.ts`: add a
  `LensCounterfactualSpec` pair `potato_sprayed` / `potato_unsprayed` that patches the same
  fixed-seed field to a forced mild-wet flowering window, applies a completed in-window fungicide
  work order to the protected arm only, and reports a `nav` metric plus pressure,
  `cumulativeQuality`, grade and `valueCents` deltas. Register it in `COUNTERFACTUAL_LENSES` and
  regenerate the reference artifact referenced by `lat.md/validity-evidence.md`.
- After the Stage 2/3 fixes make pressure intervention-responsive, extend the lens to assert the
  protected arm's persisted `blightPressure` is strictly lower and that the NAV delta exceeds the
  spray cost — otherwise the lens proves only a timing rebate.
- **Operator note:** this audit did not re-probe the dispatcher or run the lens harness; the fix
  must be validated by a fixed-seed run before publication.

## Evidence

`crop-completion-harvest.ts:1367-1372, 1448-1469` ·
`market-system.ts#createMarketSystem :433-990` (root-lot skip at `:602-614`) ·
`crop-quality.ts#POTATO_GRADE_OUTLET_ROWS :2413-2429`, `#cropQualitySaleOverlay :2453-2530` ·
`pests.ts#pestTreatmentDecision :1065-1121`, `#pestLossBand :1234-1286`,
`#potato_late_blight profile :427-441` · `field-work-advisory.ts#pestEpidemiologyAdvice :116-288` ·
`lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES :1613-1624` (committed-artifact) ·
`lat.md/validity-evidence.md#Counterfactual lens harness`, `lat.md/scoring.md`, root `README.md`.
