# Audit index — The mixed flower + oilseed sunflower farmer

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** lot/channel separation live; AUD-02 and MX-07 (no flower NAV line) remain. **Still open:** AUD-02 Medium; MX-07 Low; AUD-01 premise drift. **Resolved since prior audit:** MX-04, MX-05, MX-06, AUD-03.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



**Overall verdict: Partially functional.** Separation mechanics (flower crop ids, variety rows, `FL-` lot namespace, `bunch` vs `lb` quote units, channel grade/unit gates) are live; the flowering-heat rule and a dedicated NAV line remain. Economic viability is **not verifiable** from source alone.

Control (every matrix): seed **1** recorded, **not executed** (no dispatcher-probe or live-model authorization); ruleset **`standard`**; scenario **`standard`**; canonical `buildStartingState`; horizon **365 days / 1460 ticks**. Runtime **not runtime-probed**. Evidence: source-verified / committed-artifact / historical.

## Stage index

| Stage | Focus | Stage verdict |
|---|---|---|
| [1 — Orientation](stage-1-orientation.md) | fields, varieties, both price sets, observation | Supported |
| [2 — Separate IDs](stage-2-separate-ids.md) | crop/stand/lot ids, provenance | Supported (MX-04/05 resolved) |
| [3 — Shared field and rotation](stage-3-shared-field-and-rotation.md) | history writes, rotation penalty | Supported (AUD-02 caveat) |
| [4 — Shared labor and scheduling](stage-4-shared-labor-and-scheduling.md) | capacity contention, work-order binding | Supported |
| [5 — Bunch versus pound inventory](stage-5-bunch-versus-pound-inventory.md) | units, no bushel fallback | Supported |
| [6 — Channel separation](stage-6-channel-separation.md) | IP settlement, caller-price, wrong-lot gates | Supported (AUD-03 resolved) |
| [7 — Profit allocation](stage-7-profit-allocation.md) | per-enterprise cash/NAV | Partial (MX-07) |
| [8 — Repeatability](stage-8-repeatability.md) | two cycles, year boundary | Source-supported; economics unverifiable |

## Findings summary

- **AUD-02 — Medium** (still reproduces): no flower branch in `floweringHeatGroup`/`FLOWERING_HEAT_RULES`.
- **MX-07 — Low** (new): no dedicated flower NAV line; per-enterprise margin is an observation view, not a NAV bucket.
- **AUD-01 — Low** (not a source defect): prompt premise "no flower crop id / stem-bunch unit" is stale.

## Now-fixed since the prior audit (do not re-report)

- **MX-04** flower variety rows — `catalog/data/varieties/varieties.json:95-127`.
- **MX-05** distinct flower lot namespace — `FL-${order.id}` (`crop-completion.ts:1306`).
- **MX-06** cull outlet — `flower_cull` channel (`markets.json:108-122`).
- **AUD-03** buyer standing — `market-channels.ts:359`.
- No source, test, config, catalog, `lat.md/`, or prompt was modified by this audit.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).