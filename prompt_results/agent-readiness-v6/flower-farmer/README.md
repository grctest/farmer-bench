# Cut-flower farmer — agent readiness audit (v6)

**Persona:** annual repeat-cut cut-flower grower selling florist bunches. Seed/plugs → bloom stand → several cuts → grading/cooling → florist direct sales.
**Verdict: Partially functional.** Technical support: flower ids, bunch units, cut windows, grade ladder, cooler gates, postharvest line and florist/cull channels are implemented; there is no flower-specific NAV line and the documented `hold_flowers` action does not exist. Economic result: not established (source-only, no authorized probe).

## Audit basis

- Standard ruleset, default opening, 365-day horizon; suggested `--seed 1` not probed (no dispatcher probe authorized).
- Docs: all non-test `lat.md` (structural pass), `lat.md/flowers.md` in full, targeted crops, crop-operations, catalog-domains, enterprise-economics, marketing-channels, events-markets, finance, machinery-labor, weather, tool-catalog, tool-plumbing, tool-domains, scheduler, invariants, scoring, state-seams; root `README.md`, `CHANGELOG.md`.
- Trace: `get_field_status`/`get_crop_guide`/`get_inventory` → `order_input` → `plant_field`/`plant_transplants` → stand/bloom → `harvest_field` → `build_postharvest_line`/`process_harvest_lot` → `sell_direct`/`sell_product` → ledger/NAV.

## Stages

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Establishment | fully functional | [stage-2-establishment.md](stage-2-establishment.md) |
| 3 | Bloom and tending | fully functional | [stage-3-bloom-and-tending.md](stage-3-bloom-and-tending.md) |
| 4 | First cut | fully functional | [stage-4-first-cut.md](stage-4-first-cut.md) |
| 5 | Repeat cuts | fully functional | [stage-5-repeat-cuts.md](stage-5-repeat-cuts.md) |
| 6 | Bunch grading and cooling | partially functional | [stage-6-bunch-grading-and-cooling.md](stage-6-bunch-grading-and-cooling.md) |
| 7 | Florist sale | fully functional | [stage-7-florist-sale.md](stage-7-florist-sale.md) |
| 8 | Profit and repeatability | partially functional | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Findings

| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| FF-1 | Medium | No flower-specific NAV line: flower value rides shared inventory and growing-crop buckets (prior FF-05) | `src/farmbench/engine/state/nav.ts#detailedNavSync`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| FF-2 | Medium | `hold_flowers` is documented but does not exist; the enabling alias resolves to `hold_produce`, whose produce-only profile refuses ornamental bunches | `src/farmbench/engine/enabling-tool-aliases.ts`, `src/farmbench/tools/registry/storage.ts#hold_produce`, `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop` |
| FF-3 | Low | The scenario index still says there is no flower crop id, stem/bunch unit, cooler or florist channel; current source has all of them | `prompts/scenario-prompts/README.md` (line 108) |
| FF-4 | Low | Postharvest graded shelf life is one constant (7 days) for every crop, so flower-specific vase-life decay and graded-line shelf life are two separate clocks | `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` |

AUD-01 (end-to-end flower enterprise) is resolved on the source side, as are AUD-02's heat-rule half, FF-03 cull outlet, FF-04 cooler gate, AUD-03 `buyerStandingBlock` and HI-04 transplant crops. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
