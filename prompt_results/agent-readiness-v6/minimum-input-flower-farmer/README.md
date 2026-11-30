# Audit index — The minimum-input flower farmer (low-cost cut-stem min/max)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** no-cooler holding mode unreachable (MI-05) and no flower heat branch (AUD-02). **Still open:** MI-05 Medium; AUD-02 Medium; AUD-01 premise drift. **Resolved since prior audit:** MI-04, MI-06, AUD-03, HI-04.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



**Overall verdict: Partially functional.** Technical support is partial (a live whole-field repeat-cut flower loop exists, but two mechanics of the shoestring strategy are not reachable/calibrated). Economic viability is **not verifiable** from source alone.

Audit control (every matrix): seed **1** recorded, **not executed** (no operator authorization for a fixed-seed dispatcher probe; no live model provider); ruleset **`standard`**; opening scenario **`standard`**; opening state canonical `buildStartingState`; horizon **365 days / 1460 ticks**. Runtime **not runtime-probed**. Evidence classes: **source-verified**, **committed-artifact**, **historical**. Source-derived arithmetic can show a missing caller or an unwired mode; it cannot show a dispatcher path succeeds.

## Stage index

| Stage | Focus | Stage verdict |
|---|---|---|
| [1 — Orientation](stage-1-orientation.md) | input market, field status, profit levers, observation | Supported (generic + flower readouts) |
| [2 — Cheap establishment](stage-2-cheap-establishment.md) | cheapest seed, direct seed, deposit/short fill, no plugs | Supported |
| [3 — No-spray / no-fert tending](stage-3-no-spray-no-fert-tending.md) | input withholding reaches quality/heat | **Partial** (AUD-02) |
| [4 — Hand cutting](stage-4-hand-cutting.md) | per-cut labour, owner hours, fatigue, unique lots | Supported (MI-04 resolved) |
| [5 — Lean grading](stage-5-lean-grading.md) | no-line grading, downgrade, positive lot | Supported |
| [6 — Frugal holding](stage-6-frugal-holding.md) | no-cooler path, one-time spoilage | **Partial** (MI-05) |
| [7 — Low-price direct sale & margin](stage-7-low-price-direct-sale-and-margin.md) | caller-price rejection, standing, cull outlet, cash | Supported (MI-06 resolved) |
| [8 — Profit & repeatability](stage-8-profit-and-repeatability.md) | cash/NAV reconciliation, second cycle | Source-supported; economics unverifiable |

## Findings summary

- **AUD-02 — Medium** (still reproduces): no flower branch in `floweringHeatGroup` / `FLOWERING_HEAT_RULES`.
- **MI-05 — Medium** (partially resolved): `no_cooler` holding mode exists in the engine but has no live caller; no public tool selects it.
- **AUD-01 — Low** (not a source defect): the prompt premise "no flower crop id / unit / channel" is stale — flowers are implemented.

## Now-fixed since the prior audit (do not re-report)

- **MI-04** per-cut hand-labour charge — posted inline in `applyFlowerHarvestCompletion` (`engine/crop-completion.ts:1359-1399`).
- **MI-06** cull outlet — `flower_cull` channel in `catalog/data/markets/markets.json:108-122`, accepted by `isCullChannel` (`engine/direct-channels.ts:76`).
- **AUD-03** buyer-standing gate — `buyerStandingBlock` before pricing (`tools/registry/market-channels.ts:359`).
- **HI-04** flower transplants — flower ids in `TRANSPLANT_CROPS`.
- No source, test, config, catalog, `lat.md/`, or prompt was modified by this audit.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).