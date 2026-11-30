# The cut-flower farmer — agentic-readiness audit (v6 re-run, current source, 2026-11-29)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** flower enterprise fully implemented; AUD-02 (no flower heat branch) and FF-05 (no separate NAV line) remain. **Still open:** AUD-02 Medium; FF-05 Low; AUD-01 is prompt-premise drift, not a source defect. **Resolved since prior audit:** FF-03, FF-04, AUD-03, HI-04.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, README.md:13; `realism_v1` opt-in adds zones); opening scenario **`standard`** (`CANONICAL_OPENING_ID`); opening state canonical `buildStartingState`; horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe or live model provider was run (no operator authorization): runtime is **not runtime-probed**. Claims are **source-verified** (current `src/`/`lat.md/`), **committed-artifact** (catalog/CHANGELOG) or **historical** (prior report).

## Overall verdict

- **Technical support: Partially functional.** The flower enterprise is implemented end-to-end: two flower crop ids, a `bunch` sale unit, flowering cut windows with a persisted cut counter, state-derived grade and Night decay, `hold_flowers` with cooler capacity gates, `florist_direct` and `flower_cull` channels with standing/capacity/caller-price gates, per-cut labour, ledger/NAV settlement and transplant establishment. Remaining gaps are a missing flower branch in the flowering-heat rule (AUD-02) and no separate flower NAV bucket (FF-05).
- **Economic viability: Not verifiable.** No fixed-seed flower run was executed; `README.md:3` profitability figures describe the whole-farm scripted driver, not this persona.

## Premise correction (source-verified)

The prompt's premise — no flower crop id, no stem/bunch unit, no florist channel, no cut-flower tool — is false in current source. `FLOWER_CROP_IDS = ['cut_flowers','sunflower_flowers']` (`catalog/schemas.ts:68`), both in `CROP_IDS`; `engine/flower-contract.ts`, `flower-quality.ts`, `flower-enterprise.ts` own the enterprise; `lat.md/flowers.md` is the design map; `CHANGELOG.md:7` records the addition (**committed-artifact**). Every flower symbol cited in these documents exists in the tree.

## Severity counts — Critical 0, High 1, Medium 1, Low 1

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Establishment | Functional (source-only) | [stage-2-establishment.md](stage-2-establishment.md) |
| 3 Bloom and tending | Partially functional | [stage-3-bloom-and-tending.md](stage-3-bloom-and-tending.md) |
| 4 First cut | Functional (source-only) | [stage-4-first-cut.md](stage-4-first-cut.md) |
| 5 Repeat cuts | Functional (source-only) | [stage-5-repeat-cuts.md](stage-5-repeat-cuts.md) |
| 6 Bunch grading and cooling | Functional (source-only) | [stage-6-bunch-grading-and-cooling.md](stage-6-bunch-grading-and-cooling.md) |
| 7 Florist sale | Functional (source-only) | [stage-7-florist-sale.md](stage-7-florist-sale.md) |
| 8 Profit and repeatability | Not verifiable | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Top open issues

1. **AUD-01 (High):** prompt/prior-audit premise denies the enterprise current source implements.
2. **AUD-02 (Medium):** no flower branch in `floweringHeatGroup`/`FLOWERING_HEAT_RULES`.
3. **FF-05 (Low):** no separate flower NAV bucket (generic inventory only).

## Now-fixed items (do not re-report) — re-verified 2026-11-29

- **FF-03 (was High):** `flower_cull` channel now exists in `catalog/data/markets/markets.json:108-122` with `accepted_grades:['cull']`, `capacity_unit:'bunch'`, -60% premium (**source-verified / committed-artifact**).
- **FF-04 (was Medium):** a buildable `flower_cooler` asset with `flowerCoolingGate`/`flowerCoolerCapacityGate` (`engine/infrastructure-assets.ts:305,379`) gates `hold_flowers` (`tools/registry/storage.ts:1073`), and flower cut/quality invariants exist (`invariants.ts:999`, `invariants-sensing-marketing-water.ts:195`) (**source-verified**).
- **AUD-03 (was Medium):** `sell_direct` calls `buyerStandingBlock` (`tools/registry/market-channels.ts:359-370`).
- **HI-04 (was High):** both flower ids in `TRANSPLANT_CROPS` (`engine/transplants.ts`).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).