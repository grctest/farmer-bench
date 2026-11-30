# Audit index — The high-input premium flower farmer

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** high-input pollination live; only AUD-02 (no flower heat branch) remains. **Still open:** AUD-02 Medium; AUD-01 premise drift. **Resolved since prior audit:** HI-05, HI-06, HI-04, AUD-03.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



**Overall verdict: Partially functional.** The premium input chain (transplants, protected structure/climate, irrigation/fertigation, pollination sensitivity, grading/cooling, florist contracts with shortfall) is live in source; one calibration gap remains (AUD-02). Economic viability and payback are **not verifiable** from source alone.

Control (every matrix): seed **1** recorded, **not executed** (no dispatcher-probe or live-model authorization); ruleset **`standard`**; scenario **`standard`**; canonical `buildStartingState`; horizon **365 days / 1460 ticks**. Runtime **not runtime-probed**. Evidence: source-verified / committed-artifact / historical.

## Stage index

| Stage | Focus | Stage verdict |
|---|---|---|
| [1 — Orientation](stage-1-orientation.md) | structure/climate/field/observation | Supported |
| [2 — Transplants](stage-2-transplants.md) | compatibility, batch expiry, one-time use | Supported (HI-04 resolved) |
| [3 — Protection and climate](stage-3-protection-and-climate.md) | capital, night energy, humidity, faults | Supported |
| [4 — Irrigation and fertility](stage-4-irrigation-and-fertility.md) | water/fert charges reach quality/yield | Supported (AUD-02 caveat) |
| [5 — Bloom pollination](stage-5-bloom-pollination.md) | hive sensitivity, bloom-spray risk | Supported (HI-05 resolved) |
| [6 — Premium cutting and grading](stage-6-premium-cutting-and-grading.md) | grade, cool, shelf life | Supported |
| [7 — Cooling and florist contracts](stage-7-cooling-and-florist-contracts.md) | standing, slots, IP/identity, receivables | Supported (AUD-03 resolved) |
| [8 — Profit and payback](stage-8-profit-and-payback.md) | capital/energy payback, year rollover | Source-supported; economics unverifiable |

## Findings summary

- **AUD-02 — Medium** (still reproduces): no flower branch in `floweringHeatGroup` / `FLOWERING_HEAT_RULES`, so tuned climate inputs reach flower grade only via generic weights.
- **AUD-01 — Low** (not a source defect): prompt premise "no premium flower enterprise / grade table / pollination / contract" is stale.

## Now-fixed since the prior audit (do not re-report)

- **HI-05** flower pollination — flower ids now in `CROP_POLLINATION` (`engine/bees.ts:534-535`) feed live `pollinationFactor`/`requiredHivesPerAcre`; `bloomSprayHiveRisk` (`:554`) keys on `pollinationSensitivity`, covering flowers.
- **HI-06** cull outlet — `flower_cull` channel (`markets.json:108-122`).
- **HI-04** flower transplants — flower ids in `TRANSPLANT_CROPS`.
- **AUD-03** buyer standing — `buyerStandingBlock` (`market-channels.ts:359`).
- No source, test, config, catalog, `lat.md/`, or prompt was modified by this audit.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).