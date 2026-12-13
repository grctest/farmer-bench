# Silo-heating warm-wet-grain farmer - findings and fixes

Ranked Critical / High / Medium / Low. Every finding is **source-verified** against current `src/farmbench`; runtime was not re-probed (fixed setup for any future probe: `--seed 1`, current ruleset, "standard diversified farm", 365 days).

Severity meaning: **Critical** = the loop cannot run or is unwinnable; **High** = the core lens mechanic is materially wrong or unreachable; **Medium** = partial, misleading or uncalibrated seam; **Low** = cosmetic, advisory or robustness.

## Summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 0 | - |
| Medium | 3 | SH-1, SH-2, SH-3 |
| Low | 3 | SH-4, SH-5, SH-6 |

Resolved since the matching audit, re-confirmed in current source: the heating step is no longer notice-only - it debits bushels and value and posts a balanced ledger entry (`src/farmbench/engine/market-system.ts:664-790`); the oilseed threshold is used by the Night predicate and the storage readout for stored lots (`src/farmbench/engine/storage-logistics.ts:1050-1078`; `src/farmbench/engine/drying.ts:1776`, `1800`); and `get_storage_status` now passes each lot's recorded grain temperature (or the labelled 25 C provisional) instead of air temperature (`src/farmbench/tools/registry/observability.ts:276-298`). The prompt's caveat is therefore only half current: the 25 C assumption remains, the "grain gate for oilseed" holds only for lots without a bin record.

## Medium

### SH-1 - The oilseed gate depends on a bin record: pre-bin oilseed is judged as grain

- Evidence class: source-verified.
- Location: `src/farmbench/engine/storage-logistics.ts:1050-1109`; `src/farmbench/engine/market-system.ts:664-673`; `src/farmbench/engine/drying.ts:1776`, `1800`; `src/farmbench/tools/registry/storage.ts:375-398`, `1918-1922`, `2515-2520`; wet clock `src/farmbench/engine/drying.ts:1683-1716`.
- Why: `wetHoldingLimitHours` is stamped at harvest for any wet grain/oilseed lot, but `storageQuality.handlingClass` (the oilseed flag) is only written at bin entry/move. A wet canola or sunflower lot staged in a wagon therefore has a heating clock yet is evaluated with the grain gate (20%/24 h) instead of the oilseed gate (15%/12 h) in both the Night predicate and the readout - so the lower oilseed threshold the lens advertises does not apply until the lot is binned.
- Exact fix: derive the oilseed flag from the catalog handling profile (`grainHandlingCropIdFor(lot.productId)`) in `siloHeatingRiskLots` and `grainStorageRiskReadout`, falling back to `storageQuality.handlingClass` only when the catalog is unavailable.
- Positive regression: a 16%-moisture canola lot with 20 holding hours and no storage record reports `siloHeatingRisk: true` and loses bushels at Night; the same lot under the grain gate does not.
- Negative regression: a stored oilseed lot with a handling class behaves exactly as today, and a corn lot is unchanged.

### SH-2 - Staged wet lots are priced at Night but absent from the storage view

- Evidence class: source-verified.
- Location: `src/farmbench/engine/observe-views-slices.ts:159` (`storedLots` filter) versus `src/farmbench/engine/market-system.ts:600-650` (processes unstored lots with numeric moisture).
- Why: a harvested wet lot staged outdoors (or whose bin was sold/removed) still accrues wet-holding hours and can heat, and the Night pass shrinks it, but the observation storage view lists only lots with a `storageStructureId`. The agent sees no heating row for the very lots losing bushels; only the post-hoc notice reports it.
- Exact fix: in `grainStorageView`, include lots without a structure id that carry a numeric moisture (structure id `null`, `staged: true`) in `lotRows`, or add a `stagedLots` section with the same `grainStorageRiskReadout`.
- Positive regression: an unstored wet lot with 30 holding hours appears with `siloHeatingRisk: true` and `enablingTool: 'manage_storage'`.
- Negative regression: dry unstored lots and non-grain lots stay omitted, and stored-lot ordering is unchanged.

### SH-3 - Ambient warmth never reaches stored grain temperature

- Evidence class: source-verified.
- Location: `src/farmbench/engine/storage-logistics.ts:93-113` (`withAerationMetadata`, the only weather-driven writer), `src/farmbench/engine/bin-entry.ts:208-240` (bin entry); readers `src/farmbench/engine/market-system.ts:573`, `670`; `src/farmbench/engine/food-safety.ts:278-281`.
- Why: `lat.md/weather.md#Daily weather` and the lens frame ambient warmth as the driver of heating, but a harvested lot starts with no temperature and stays at the provisional 25 C (or 20 C at the sale gate) until the agent aerates or enters the bin. Hot weather never raises bin temperature and cool weather never lowers it, so the seasonal weather stage of this lens is cosmetic, and the warm-wet predicate is mostly driven by moisture and hours.
- Exact fix: in the Night storage pass, relax each lot's temperature toward a weather-derived bin temperature, e.g. `grainTemperatureC = prior + (ambientBinTempC - prior) * 0.1` with `ambientBinTempC` from the seeded daily tMin/tMax (faster cooling right after `lastAeratedDay`), clamped to a sensible range.
- Positive regression: a lot held through a hot week without aeration shows a rising grain temperature and eventually crosses the 20 C gate; an autumn week lowers it.
- Negative regression: a lot aerated on a cold day keeps the stamped cool temperature for that day, and a lot with no moisture clock is unchanged.

## Low

### SH-4 - The `silo_heating` event is a dead proposal, and `siloHeatingRiskLots` has no caller

- Evidence class: source-verified.
- Location: `src/farmbench/engine/storage-logistics.ts:1123-1144` (`SILO_HEATING_EVENT_PROPOSAL`), `1080-1109` (`siloHeatingRiskLots`); absent from `src/farmbench/catalog/data/events/events.json`.
- Why: the event never rolls, so the "flare" never reaches the agent - the notice path is the only signal - and the helper that would gate it is referenced only inside the proposal's own doc string. The proposal also hardcodes 25 C in its gate, which would not match the Night predicate for a lot with a recorded temperature.
- Exact fix: either add the catalog row and gate its roll on `siloHeatingRiskLots(inventory, lot.grainTemperatureC ?? PROVISIONAL_WARM_GRAIN_TEMP_C).length > 0`, or delete the constant and document notice-only behaviour in `lat.md/environmental-systems.md`.
- Positive regression: with the catalog row, a bin at 22% moisture and 30 h raises one `silo_heating` event; a clean farm never rolls it.
- Negative regression: lots below the gates produce no event and the notice/loss boolean is unchanged.

### SH-5 - The 25 C warm-grain assumption is duplicated, and the sale gate uses 20 C

- Evidence class: source-verified.
- Location: `src/farmbench/engine/market-system.ts:573`; `src/farmbench/tools/registry/observability.ts:234`; `src/farmbench/engine/drying.ts:1773` (default 25); `src/farmbench/engine/food-safety.ts:278-281` (20 C fallback used by `effectiveGradeForLot` and the spot/elevator pricing).
- Why: the assumption that binds the heating notice and the loss is a local literal in one file and an unnamed default in another, while the sale-grade gate that prices mycotoxin uses a different 20 C fallback. A calibration change in one place silently desynchronises the readout from settlement, and the same lot is scored at two different temperatures by two authorities.
- Exact fix: export `PROVISIONAL_WARM_GRAIN_TEMP_C` from `storage-logistics.ts` and use it in the Night pass and readouts; make `lotBinTemperatureC` take the caller's assumption (or the shared constant) instead of its own 20 C literal, or document why the sale gate differs.
- Positive regression: changing the shared constant moves every readout and the Night predicate together, and a lot reads the same temperature at the sale gate as in storage status.
- Negative regression: no behaviour change at the current values.

### SH-6 - Structure `riskSummary.wetHolding` means "has a limit", not "limit exceeded"

- Evidence class: source-verified.
- Location: `src/farmbench/engine/observe-views-slices.ts:151-154` versus `src/farmbench/engine/drying.ts:1813-1822` (`status === 'wet_limit_exceeded'` when `hours >= limit`).
- Why: any lot with a wet-holding clock makes the structure summary report `wetHolding: true` on the first hour, so the summary cannot distinguish a safe wet lot from one at its limit; only the per-lot `status` can.
- Exact fix: `wetHolding: readouts.some((readout) => readout.status === 'wet_limit_exceeded')` (or rename the field to `hasWetClock` and add `wetLimitExceeded`).
- Positive regression: a lot at 2 h of a 24 h limit shows `wetHolding: false`; after 24 h it shows true.
- Negative regression: dry lots keep `wetHolding: false`.
