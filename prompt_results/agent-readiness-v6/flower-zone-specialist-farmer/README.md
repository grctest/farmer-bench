# Audit index — The flower-zone specialist farmer

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** zone observability live but zone path is realism_v1-gated under standard; AUD-02 remains. **Still open:** ZO-04 Medium; AUD-02 Medium; AUD-01 premise drift. **Resolved since prior audit:** ZO-05, ZO-06, AUD-03.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



**Overall verdict: Partially functional.** Zone creation/planting/harvest/observation mechanics are live (including flower cut-count/grade/vase-life alerts and `FL-` lot provenance), but the zone surface is opt-in under `realism_v1` rather than the recorded `standard` control, and the flowering-heat rule has no flower branch. Economics are **not verifiable** from source alone.

Control (every matrix): seed **1** recorded, **not executed** (no dispatcher-probe or live-model authorization); ruleset **`standard`** with zone claims explicitly qualified as **`realism_v1`**-gated (`README.md:14`); scenario **`standard`**; canonical `buildStartingState`; horizon **365 days / 1460 ticks**. Runtime **not runtime-probed**. Evidence: source-verified / committed-artifact / historical.

## Stage index

| Stage | Focus | Stage verdict |
|---|---|---|
| [1 — Orientation](stage-1-orientation.md) | zone ids, acres, stand/quality, zone alerts | Supported (realism_v1) |
| [2 — Zone setup](stage-2-zone-setup.md) | bounds, tolerance, unique ids, acres total | Supported (realism_v1) |
| [3 — Per-zone planting](stage-3-per-zone-planting.md) | scope parse, fanout, validation | Supported (realism_v1) |
| [4 — Per-zone cut counts](stage-4-per-zone-cut-counts.md) | positive count, unique lot, cut number | Supported (ZO-05 resolved) |
| [5 — Units and quality per zone](stage-5-units-and-quality-per-zone.md) | stem unit preserved, no bu fallback | Supported (AUD-02 caveat) |
| [6 — Lot IDs and no bushel fallback](stage-6-lot-ids-and-no-bushel-fallback.md) | zone lot vs grain lot, duplicate ids | Supported |
| [7 — Repeat-cut parity](stage-7-repeat-cut-parity.md) | second cut per zone | Supported (realism_v1) |
| [8 — Observation, durability, profit](stage-8-observation-durability-and-profit.md) | zone alerts, NAV, invariants | Partial (ZO-04/AUD-02) |

## Findings summary

- **ZO-04 — Medium** (still reproduces): zone path is `realism_v1`-opt-in, not reachable under the recorded `standard` ruleset.
- **AUD-02 — Medium** (still reproduces): no flower branch in `floweringHeatGroup`/`FLOWERING_HEAT_RULES`.
- **AUD-01 — Low** (not a source defect): prompt premise "no flower crop id / stem unit / zone cut" is stale.

## Now-fixed since the prior audit (do not re-report)

- **ZO-05** flower zone alert line — `cutCount`/`flowerGrade`/`vaseLifeDaysRemaining` in `engine/zone-observability.ts:488-490,619-641`.
- **ZO-06** cull outlet — `flower_cull` channel (`markets.json:108-122`).
- **AUD-03** buyer standing — `market-channels.ts:359`.
- No source, test, config, catalog, `lat.md/`, or prompt was modified by this audit.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).