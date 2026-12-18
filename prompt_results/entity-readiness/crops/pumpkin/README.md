# pumpkin — FarmBench individual-entity readiness audit

Entity: `pumpkin` ("Pumpkins"). Prompt: `prompts/plan-prompt/crops-09-pumpkin.md`.
Mode: source-first audit of the **current** working tree. No tests, no check chain,
no live model/provider call, no fixed-seed dispatcher probe (no operator
authorization). Runtime behavior was **not re-probed**; every current claim is
**source-verified** or (where explicitly marked) **committed-artifact** /
**historical** from the prior report in this folder, which is treated only as a
lead.

## Persona / configuration record

| Item | Value |
|---|---|
| Fixed seed | `1` (declared, not replayed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical `standard` opening |
| Horizon | 365 days, 4 phases/day, 1,460 ticks |
| Agent | AI mode, full-season pumpkin grower, tool registry only |
| Runtime probe | none — static source/symbol evidence only |

Do not infer pumpkin profitability from seed 1 or from the catalog reference.
The `25,000 lb/ac × 4¢/lb` (~$1,000/ac) illustration and the ~`$600/ac` contract
estimate are **stale published illustrations**, not realised revenue.

## Overall verdict

- **Overall: Partially functional**
- **Technical support: Partial but strong.** Identity/catalog, site/soil,
  pollination (strongest effect in catalog), hand-harvest labour binding,
  produce grading, cool-holding rot/chilling, contract-gated settlement refusal,
  refused-lot disposal, tick/settlement/invariants and observation are live in
  current source. Open source-verified gaps: no stage-aware pumpkin entry in
  `WATER_STRESS_KY`, a misleading no-contract "spot fallback" story in the agent
  read surface, and unresolved provenance/calibration drift.
- **Economic viability: Not established.** No fixed-seed pumpkin economics lane
  was run, and no runtime probe was performed. Grade, pollination shortfall,
  spoilage and holding life are wired into realised price in source, but no
  profitability number is claimed.

## Stage index (section 3)

One document per stage. Each carries an evidence matrix and the complete
public-tool → registration → availability → handler → engine mutation →
scheduler/Night → observation → ledger/NAV → invariant trace.

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | fully functional | [stage-01](stage-01-identity-catalog-discovery.md) |
| 2 | Site and soil: best/worst ground | fully functional | [stage-02](stage-02-site-soil.md) |
| 3 | Nutrition: good and bad | partially functional | [stage-03](stage-03-nutrition.md) |
| 4 | Weather and climate | partially functional | [stage-04](stage-04-weather-climate.md) |
| 5 | Management practices | fully functional | [stage-05](stage-05-management-practices.md) |
| 6 | Planting calendar | fully functional | [stage-06](stage-06-planting-calendar.md) |
| 7 | Growth and monitoring | fully functional | [stage-07](stage-07-growth-monitoring.md) |
| 8 | Harvest timing | fully functional | [stage-08](stage-08-harvest-timing.md) |
| 9 | Harvest execution and grading | fully functional | [stage-09](stage-09-harvest-execution-grading.md) |
| 10 | Sale economics by grade | partially functional | [stage-10](stage-10-sale-economics.md) |
| 11 | Storage / cool holding | fully functional | [stage-11](stage-11-storage-cool-holding.md) |
| 12 | Unsellable and failed output | fully functional | [stage-12](stage-12-unsellable-output.md) |
| 13 | Profit, invariants, repeatability | not verifiable | [stage-13](stage-13-profit-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md) ·
[stages.md](stages.md) (historical index, superseded by the per-stage documents)

## Findings summary

| ID | Severity | One-line finding |
|---|---|---|
| PU-07 | **High** | No-contract guidance in `get_field_status` and the planting tool advertises a 0.8× spot fallback that the shared sale choke point actually refuses (`NO_CONTRACT`) for pumpkin. |
| PU-02 | **Medium** | No pumpkin entry in `WATER_STRESS_KY`; drought at fruit set falls back to the legacy soil-water channel and `ky = 0` diagnostics. |
| PU-01 | Low | Catalog provenance is estimate/low; the agent guide does not surface confidence. |
| PU-03 | Low | Uptake baseline targets 25 t/ac against a 25,000 lb/ac catalog ceiling. |
| PU-05 | Low | The $1,000/ac gross illustration is not labelled as a non-revenue illustration in the guide. |
| PU-06 | Low | No fixed-seed pumpkin economics lane publishes careful-vs-neglect NAV/cash. |
| PU-08 | Low | Hand-harvest labour ledger memo is hard-coded "Flower cut labour" even for pumpkin. |

Counts: **Critical 0 · High 1 · Medium 1 · Low 5**.

## Resolved since prior audit (do not re-report as open)

All items below were checked against current source and are **source-verified resolved**:

- **0.85 final-stand fraction not applied to yield** (prior finding PU-04 and the
  prompt's "Remaining caveat"). Current
  `src/farmbench/engine/crop-completion.ts:1025-1026` computes
  `finalStandFraction = crop.planting.typical_final_stand_fraction ?? 1` and
  multiplies `yieldPopulationFactor`, which feeds `yieldPotential`. Pumpkin's
  0.85 now reaches realised yield at harvest settlement.
- **Caller-controlled sale pricing** — `settledLotPriceCents` is the single
  shared choke point; caller prices/grades are ignored or echoed.
- **Pollination sensitivity** — `CROP_POLLINATION.pumpkin` uses the `strong`
  band (1.0, strongest in catalog) and reaches flowering ticks and harvest via
  `canonicalPollinationFactor` / `harvestPollinationValueFactor`.
- **Advisory-only legacy water-stress helper** — `waterStressKyDiagnostics` and
  `etWaterQualityCounterfactual` are consumed by observation/view/tool paths.
- **Grain handling resolves the produce profile** — `produceHoldingProfileForCrop`
  finds the `produce` profile for pumpkin; it does not fall through a grain bin.
- **Proposed work orders bind or queue before seed consumption** and
  `MULCH_BONUS_CROPS` is live at harvest.
