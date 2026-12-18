# Stage 5 — Multi-year maturation and the bearing gate

**Result: fully functional (in-year bearing for strawberry).** Evidence: **source-verified** + **source-derived arithmetic** (no runtime probe). Persona: seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon (declared only).

## Complete trace

- **Public tool / action / schema.** `harvest_perennial_block`, order 150.5, domain `field_work`, phase `M/A/E` (`tools/registry/perennial-blocks.ts:359–421`), closed schema `fieldId`/`field_id` + `dry_run`; `REQUIRED_TOOL_ARGS.harvest_perennial_block = [['fieldId','field_id']]` (registry.ts:595). Seed is supplied to the engine from `context.seed` (tool 395–400), so the yield-noise draw is run-seeded, never caller-forged.
- **Registration / availability.** Single entry; no hidden domain prerequisite; 3 owner hours (31–33).
- **Bearing gate.** `harvestBlock` (`perennial-blocks.ts:962–999`) computes `age = clock.yearIndex - establishedYearIndex + 1` (980) and returns `NOT_BEARING` while `age < profile.bearingAgeYears` (981). For strawberry `bearingAgeYears: 1`, so a block established in year Y is bearing in year Y; the additional same-day guard `clock.yearIndex === establishedYearIndex && clock.day <= establishedDay` returns `NOT_BEARING` (982–987), preventing a same-day crop before it has grown.
- **Once-per-year / duplicate guards.** Field-level `lastPerennialHarvestYearIndex === clock.yearIndex` → `ALREADY_HARVESTED` (975–979); a non-advisory, non-skipped yield record for the year → `ALREADY_HARVESTED` (990–999); existing `FRUIT-<fieldId>-<year>` lot → `DUPLICATE_LOT` (1000–1003, remapped to `PRECONDITION_FAILED` with `reason: 'DUPLICATE_LOT'` in the tool 409–417). The field-level marker survives removal/re-establishment (comment 415–417, 975–977).
- **Horizon honesty.** `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR / 365) = 1` (110). `perennialBlockView` derives `yearsToBearing = max(0, bearingAgeYears - ageYears)`, `bearsWithinHorizon = yearsToBearing <= horizonYears` (1552–1558), and `get_perennial_status` sets `noMonetizationPath`/`paybackBeyondHorizon` for `bearingAgeYears > 1` profiles (tools registry 589–591, 669–689). Apple/grape/peach/cherry are correctly reported as capital/NAV plays; strawberry is the only profile with `inHorizonSaleOutlet: 'sell_perennial_fruit'`.
- **Provisional marker.** Yield/price are `FAST_BEARING_PERENNIAL_PROVISIONAL` (206–213), registered with `confidence: 'low'`, `tolerancePct: 50` (`catalog/provisional.ts:892–900`, `source-register.ts:1424–1439`). `harvestBlock` applies a 50% haircut (`fastBearingProvisionalHaircutPct` 217–231) and stamps the lot and result (1054–1115) — see stage 7. This is an explicit unverified marker, not a calibrated in-year yield claim.
- **Observation.** `get_perennial_profiles` discloses `yearsToBearing`, `noMonetizationPath`, `inHorizonSaleOutlet` and the provisional object (567–604); `perennialBlockView` publishes `bearsWithinHorizon`/`nextHarvestYearIndex` (1565–1600); `observe.ts#buildObservation` labels those four block fields `advisory-projection` (4229–4232).

## Evidence matrix

| Gate | Verdict | Source evidence |
|---|---|---|
| Exposed | ✓ | Single harvest registration; status/profile reads disclose bearing and horizon. |
| Reachable | ✓ | From a bearing block in `M/A/E` with cash-free action and 3 owner hours. |
| Executed | ✓ | `harvestBlock` applies age, same-day, once-year and duplicate-lot guards before minting. |
| Effective | ✓ | In-year harvest is possible because `bearingAgeYears: 1`; the lot exists only after the gate passes. |
| Observable / recoverable | ✓ | `NOT_BEARING`, `ALREADY_HARVESTED`, `DUPLICATE_LOT` codes; `nextTool`/`nextHarvestYearIndex` guide recovery. |
| Settled / durable | ✓ | `lastPerennialHarvestYearIndex` and bounded yield history persist; lot is inventory. |
| Repeatable / economical | △ | Repeatability source-verified; economics provisional and not runtime-verified (stage 12). |

**Source-derived arithmetic (not a run).** With `PERENNIAL_RUN_HORIZON_YEARS = 1` and `bearingAgeYears = 1`, `yearsToBearing = 0` on the establishment year, so the first harvest is inside the horizon provided the establishment day has passed. The profile's `chillHours: 400` is not a runtime gate for blocks (PS-05).
