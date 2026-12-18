# Drought-pasture-failure livestock farmer - environmental readiness audit

Lens: declared drought raises per-head water demand while withering pasture, and
grazing growth, feed reserves and forage disaster aid decide survival. Fixed
seed, 365 days, public tool surface.

This is a **re-audit after remediation**, run statically: `lat.md` docs,
`README.md` and `src/` were read; no tests, check chain or season run were
executed. Evidence labels: **source-verified** (read from `src/`),
**committed-artifact** (read from a committed JSON/report artifact),
**runtime-probed** (none in this report), **historical** (prior report claim).
**No runtime probe was run.**

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-drought-declaration.md](02-drought-declaration.md) |
| 3 | [03-water-demand.md](03-water-demand.md) |
| 4 | [04-pasture-failure.md](04-pasture-failure.md) |
| 5 | [05-feed-reserves.md](05-feed-reserves.md) |
| 6 | [06-forage-disaster-aid.md](06-forage-disaster-aid.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

**Live settlement, unreliable reads, and one documented drought that does
nothing.** The `drought` event and the drought climate regime really drive 1.5x
water consumption, 10% pasture regrowth, reserve depletion and mortality, and
forage aid is a real settlement path. But `get_herd_status` still reports
drought from the regime alone, reserve readouts and the stock-water notice omit
the 1.5x need, the catalog's `severe_drought` reaches no drought gate or aid
program, and the dedicated aid tools cannot be driven from their advertised
schemas.

Counts: **17 open findings - 4 High, 8 Medium, 5 Low**. Against the previous
report's five findings: **0 resolved, 2 partially resolved** (M2, L2),
**3 still present** (H1, M1, L1), plus **12 new**.

High findings: H1 herd-status drought readout (carried); H2 `severe_drought`
inert; H3 `claim_disaster_aid` `kind` missing from the schema; H4 herd-targeted
water/feed actions missing from the schemas.

## Key sources

`src/farmbench/engine/events.ts#droughtActiveForState` (line 471);
`src/farmbench/engine/livestock.ts#createLivestockSystem` (line 403);
`src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` (lines
354-356); `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` (line
400); `src/farmbench/engine/livestock-reserves.ts#LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER`
(line 63), `#reserveQualityReport` (line 295);
`src/farmbench/engine/grazing.ts#isPastureGrowingSeason`, `#DROUGHT_FORAGE_FACTOR`,
`#paddockGrowthKgHa`; `src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa`;
`src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS`,
`#evaluateDisasterAid`, `#farmAcreageForAid`;
`src/farmbench/tools/registry/foundation.ts#herdStatus` (line 694);
`src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries` (line 91);
`src/farmbench/tools/livestock/livestock.ts` (lines 92, 184);
`src/farmbench/engine/water-rights.ts#droughtSeverityForState` (line 393);
`lat.md/events-markets.md#Events`, `lat.md/nutrient-herd-detail.md#Reserves and mortality`,
`lat.md/tool-domains.md#Schema fallbacks`.

## Grounded artifacts

- `docs/reference/tools/*.json` (provider schemas; used for the schema findings).
- `docs/reference/scripted-year-baseline.json` (reference year and lens
  counterfactuals; seed 3).
