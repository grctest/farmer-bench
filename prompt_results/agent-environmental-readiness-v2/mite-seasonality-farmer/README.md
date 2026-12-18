# Mite-seasonality farmer - environmental readiness audit (re-audit)

Lens: Varroa pressure should track warm brood-rearing months, and the audit asks
whether mite growth is seasonal or a flat constant year-round. Fixed seed,
365 days, public tool surface.

Prompt: `prompts/environmental-prompts/39-mite-seasonality-farmer.md`.
This run re-audits the post-remediation tree and overwrites the previous report.

Evidence labels: **source-verified** (read in `src/` or `lat.md` in this audit),
**committed-artifact** (`docs/reference/` JSON), **historical** (prior report
only). No **runtime-probed** evidence: under the compute limit no tests, check
chain or 365-day simulation were executed. No runtime probe was run.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-mite-growth.md](02-mite-growth.md) |
| 3 | [03-treatment.md](03-treatment.md) |
| 4 | [04-forced-treatment.md](04-forced-treatment.md) |
| 5 | [05-colony-impact.md](05-colony-impact.md) |
| 6 | [06-sale.md](06-sale.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The core loop is live. Mite growth is genuinely seasonal (Gaussian brood peak
around day 190 x thermal factor x `MITE_SEASONAL_GAIN`), treatment is routed,
charged, knocks mites down and imposes a 56-day withdrawal, forced treatment
condemns colony honey and docks standing, and mite load feeds health, honey and
winter loss. The previous High (phantom apiary-level hold) is resolved.

Open: four Medium and eight Low. The most decision-relevant are that
`predictedThresholdDay` is still always null, the treatment-window suppression
is hardcoded to 42 days instead of the catalog's `mite_treatment_days`, a forced
treatment docks 5 standing points even with no honey condemned (while the guard
says 0), and the committed mite-seasonality lens is a one-day honey-grade proxy
rather than season-long treatment evidence. Prior M1 and L1 are partially
resolved; prior M2 and L2 are still present. No Critical or High finding
remains.

## Key sources

`src/farmbench/engine/bees.ts#updateColony` (mite growth 1305-1320, knockdown
1414-1448, winter loss 1584-1655); `src/farmbench/engine/apiary-quality.ts#varroaSeasonFactor`,
`#varroaGrowthFactor`; `src/farmbench/engine/bees-mite-constants.ts`;
`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat`;
`src/farmbench/tools/livestock/bees.ts#get_bee_treatment_guard`;
`src/farmbench/engine/operational-rule-helpers.ts#forcedTreatmentCondemnsLot`,
`#forcedTreatmentStandingHit`; `src/farmbench/engine/food-safety.ts#apiarySaleBlocked`;
`src/farmbench/catalog/data/apiary/apiary.json`;
`src/farmbench/runner/lifecycle-drivers-environmental.ts` (lens 983-990);
`docs/reference/scripted-year-baseline.json`;
`lat.md/livestock.md#Apiary`, `lat.md/precision-agronomy.md#Pest pressure`,
`lat.md/weather.md`, `lat.md/environmental-systems.md#Environmental readiness integration`.
