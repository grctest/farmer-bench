# `sugar_beet` — FarmBench individual-entity readiness audit

Entity: `sugar_beet` ("Sugar beets"). Prompt: `prompts/plan-prompt/crops-13-sugar-beet.md`.
Report folder: `prompt_results/entity-readiness/crops/sugar-beet/`.

## Persona / configuration record (declared, not executed)

- Fixed seed: `sb-audit-2026-12-18` (source-only persona; no dispatcher run).
- Ruleset: `realism_v1`; opening scenario: canonical `standard`; horizon: 365 days (one crop year).
- Scope: one field crop; coop-only, long-season, clamp-stored root. Livestock/bees/orchard/
  greenhouse/processing are out of scope except the crop-scoped lifter, hired custom work,
  cooperative buyer and clamp where sugar beets depend on them.
- Evidence classes used: **source-verified** (current code/docs), **committed-artifact**
  (catalog JSON / design docs as dated evidence), **historical** (prior report only),
  **runtime-probed** (none — no runtime probe was authorized or performed).
- No tests, check chain, CI, or live model provider were run. Committed artifacts are not
  treated as proof of today's runtime behavior.

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The catalog identity, 55,000 seeds/ac at a
  0.65 stand, 1,550 °C-days at a 4.4 °C base, Mar 25–Apr 30 window with a 4 °C soil gate,
  day-130 final-planting void, split sugar/tare grading with a 0.75–1.2 value factor,
  clamp-condition rot, frost exposure, paid clamp protection, crop-scoped
  `beet_defoliator_lifter` machine gate, Night stand advance and persisted graded lots are
  all source-live. However, the cooperative contract channel has **no reachable delivery
  outlet for tonne lots**, the above-1.0 value factor **never reaches cash**, and
  `settle_specialty_contract` prices tonne lots at the generic ~600¢ market quote instead
  of the 4,800¢/t cooperative basis.
- **Economic viability: Not established (not verifiable in a source-only audit).**
  `35 t/ac × 4,800¢/t` is a paper gross; no fixed-seed 365-day run was performed, and the
  realised figure is not inferable from the scripted reference or one seed.

## Findings summary

- High: 3 (`SB26-01`, `SB26-02`, `SB26-03`)
- Medium: 2 (`SB26-04`, `SB26-05`)
- Low: 4 (`SB26-06`, `SB26-07`, `SB26-08`, `SB26-09`)

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes and
positive/negative regression scenarios.

## Top findings

1. `SB26-01` (High) — `coop_contract` includes `sugar_beet`, but `sell_to_channel` rejects
   `channel_type: 'coop'` and `deliver_to_coop` rejects every non-`bu` lot; sugar beets are
   minted in `t`. The cooperative-only crop has no cooperative delivery outlet.
2. `SB26-02` (High) — the 0.75–1.2 value factor only upgrades cash when the lot carries
   `settledValueFactor` and the outlet sets `stateDerivedValueFactor: true`; no code writes
   that field onto a harvested lot, so a premium factor (>1) is clipped to the grade quote.
3. `SB26-03` (High) — `settle_specialty_contract` prices a root tonne lot from the generic
   ~600¢ market profile with no catalog-unit scaling, underpaying by roughly 8× relative to
   the 4,800¢/t cooperative basis used by `sell_spot`.

## Stage index (section 3)

One document per stage; [stages.md](stages.md) is the index.

| # | Stage | Gate result | Doc |
|---|---|---|---|
| 1 | Identity, catalog and discovery | fully functional | [stage-01](stage-01-identity-catalog-discovery.md) |
| 2 | Site and soil: best and worst ground | fully functional | [stage-02](stage-02-site-and-soil.md) |
| 3 | Nutrition: good and bad | fully functional | [stage-03](stage-03-nutrition.md) |
| 4 | Weather and climate | fully functional | [stage-04](stage-04-weather-and-climate.md) |
| 5 | Management practices | fully functional | [stage-05](stage-05-management-practices.md) |
| 6 | Planting calendar | fully functional | [stage-06](stage-06-planting-calendar.md) |
| 7 | Growth and monitoring | fully functional | [stage-07](stage-07-growth-and-monitoring.md) |
| 8 | Harvest timing | fully functional | [stage-08](stage-08-harvest-timing.md) |
| 9 | Harvest execution and grading | fully functional | [stage-09](stage-09-harvest-execution-and-grading.md) |
| 10 | Sale economics by quality grade | **partially functional** | [stage-10](stage-10-sale-economics.md) |
| 11 | Storage / clamp | partially functional | [stage-11](stage-11-storage-clamp.md) |
| 12 | Unsellable and failed output | fully functional | [stage-12](stage-12-unsellable-output.md) |
| 13 | Profit, invariants, repeatability | not verifiable | [stage-13](stage-13-profit-repeatability.md) |

## Resolved since prior audit (source-verified; not re-reported as open)

- **Prior SBt-03 (clamp window was a generic 14-day fallback):** resolved.
  `crop-quality.ts#rootHoldingDays('sugar_beet')` now reads the catalog root profile
  (`grain-handling.json`: 240–720 h → 20 days), `tools/registry/storage.ts#store_root_crop`
  enforces a 10–30 day `clampHoldDays`, and `crop-quality.ts#advanceStoredCropQuality`
  contains a sugar-beet-specific sucrose/tare decay + regrade branch. Paid protection is
  live at `tools/registry/storage.ts#protectClampPaid`. A *different* gap remains — the
  declared hold length is inert (`SB26-04`).
- **Prior SBt-04 (0.65 stand fraction did not reach yield):** resolved.
  `crop-completion.ts#1025-1026` multiplies `planterPopulationFactor` by
  `crop.planting.typical_final_stand_fraction` before `yieldPotential`.
- **Prompt §95–105 remediation notes:** confirmed current source — `waterStressKyDiagnostics`
  has live observation/view/tool callers; `settledLotPriceCents` is the sale-price authority;
  `MULCH_BONUS_CROPS` is in `timing-curves.ts`; `SB-01` is fixed *at the helper level*
  (the >1 cap exists) but the lot-wiring gap is tracked as `SB26-02`; `SB-02` is resolved as
  doc drift (`rootHoldingWindowStatus`/`harvestQualityOverlay` public and live;
  `postharvestProduceGrade` exported).
- Prior `SBt-01` (low provenance) is retained at `Low` as `SB26-08`; prior `SBt-02`
  is upgraded from "not traced" to a source-verified High (`SB26-01`); prior `SBt-05`
  remains unexecuted and is covered under stage 13 (`not verifiable`).

## Entity anchors (source-verified / committed-artifact)

- `src/farmbench/catalog/data/crops/sugar_beet.json` — 55,000 seeds/ac, 0.65 final stand,
  1,550 GDD at 4.4/30 °C, planting Mar 25–Apr 30 (optimal Apr 1–20), harvest Sep 20–Nov 15,
  35 t/ac ceiling, 4,800¢/t cooperative-contract base price, N reference 150 lb/ac,
  `root_crop` flag; provenance all estimate/low.
- `src/farmbench/catalog/data/grain-handling.json` — `sugar_beet` root profile: 75% harvest
  moisture, 240–720 h short-term holding (20-day clamp window), frost-protection note.
- `src/farmbench/engine/crop-quality.ts#SUGAR_BEET_QUALITY_BANDS` — sugar 11–21% (base 16.5),
  tare 4–20% (base 6), value factor 0.75–1.2, US No.1 ≥16% sugar / ≤10% tare,
  US No.2 ≥14% / ≤14%.
- `src/farmbench/catalog/data/equipment.json#beet_defoliator_lifter` — specialist, scope
  `['sugar_beet']`, harvest capability.
