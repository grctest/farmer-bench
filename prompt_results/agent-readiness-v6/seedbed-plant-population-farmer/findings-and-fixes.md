# Findings and fixes -- seedbed and plant-population farmer

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed. Counts (enhanced): 0 Critical, 0 High, 0 Medium,
4 Low; 1 Medium invalidated (SP-01, already implemented in current source).

---

## [INVALIDATED] SP-01 (Medium) -- Population target is not surfaced by `get_field_status`

- Evidence class: source-verified (current code invalidates the original claim).
- Invalidated: `get_field_status` now publishes `targetPlantsPerAcre` (`observability.ts:640-645`)
  and an `establishment` block containing `populationFactor`, `seedQuality`,
  `yieldPotentialPerAcre` and `seedPopulationBand` (`observability.ts:1145-1150` ->
  `w3-read-tools.ts:84-104`). The proposed fix (both fields) is already implemented; no action.
- Original claim (kept for history): the stand persists `targetPlantsPerAcre`
  (`src/farmbench/engine/crop-completion.ts:1119-1123`) and replant advice reads it, but
  `get_field_status` had no target-population readout.

---

## SP-02 (Low) -- Mass/volume units can be read as seeds

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`
  (`:85`-`:91`).
- Why: when `seedRateSeedsPerAcre` returns `null` (no seed-count metadata for a `lb/ac` or
  `bu/ac` rate), the code falls back to `rawSeedsPerAcre`, treating pounds/bushels as a seed
  count. For catalog crops `assertSeedPopulations` prevents this, but the fallback silently
  mis-scales any future crop without metadata.
- Exact fix: when the unit is mass/volume and conversion returns `null`, skip the population
  factor (or reject with a specific code) instead of substituting the raw quantity.
- Regression scenario (positive): a `seeds/ac` rate uses the raw quantity directly.
- Regression scenario (negative): a `lb/ac` rate with no metadata must not be interpreted as
  seeds/acre.
- Re-verified: `crop-interventions.ts:82-91` (source-verified) -- the `?? rawSeedsPerAcre`
  fallback is unchanged; `assertSeedPopulations` still guards catalog crops
  (`catalog/seed-populations.ts:268`, called from `catalog/crops.ts:109`).

---

## SP-03 (Low) -- `SEEDEBED_ESTABLISHMENT_BONUS_PCT` is a fraction

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/crop-interventions.ts` (`:126`, used `:117`, `:121`).
- Why: the constant is named `_PCT` but is `0.08` and is used both as the bonus and as the
  upper cap (`1 + SEEDEBED_ESTABLISHMENT_BONUS_PCT`). The naming invites a future caller to
  pass `8` for "8 percent".
- Exact fix: rename to `SEEDBED_ESTABLISHMENT_BONUS_FRACTION` (value 0.08) and update callers,
  or store `8` and divide by 100 at use.
- Regression scenario (positive): a fully prepared same-year seedbed gains exactly 8%.
- Regression scenario (negative): a prior-year seedbed flag gains 0%.
- Re-verified: `crop-interventions.ts:117,121,126` (source-verified) -- the constant is still
  `0.08` and is still used both as the bonus scale and as the `1 +` cap; the `SEEDEBED` typo is
  unchanged.

---

## SP-04 (Low) -- Stale note: plate/meter/cleanout were "warning-only"

- Evidence class: source-verified (current code), historical (prior note).
- File/symbol: `src/farmbench/tools/registry-work-order-planting.ts` (`:1162`, `:1179`, `:1197`).
- Why: the prior SP-02 said mismatches only warn. Current source returns blocking codes
  `PLATE_MISMATCH`, `METER_MISMATCH`, `TENDER_CLEANOUT_REQUIRED` with `enablingTool:
  configure_machine`. The note is stale.
- Exact fix: update the audit note to record the hard gate.
- Regression scenario (positive): matching plate/meter and verified cleanout -> order proceeds.
- Regression scenario (negative): mismatched plate -> `PLATE_MISMATCH`, no order booked.
- Re-verified (corrected line refs): the hard gates now sit at
  `registry-work-order-planting.ts:1168` (`PLATE_MISMATCH`), `:1185` (`METER_MISMATCH`) and
  `:1204` (`TENDER_CLEANOUT_REQUIRED`), each with `enablingTool: configure_machine`
  (source-verified). The finding itself is confirmed; only the cited line numbers drifted.

---

## SP-05 (Low) -- Deprecated crusting helper hard-codes loam

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/timing-curves.ts#crustingStandFactor` (`:233`, `:244`).
- Why: the deprecated wrapper calls `crustingEmergenceLossFraction(rain, 'loam')`, so any
  remaining caller would get loam behaviour regardless of the field texture, while the live
  path (`crop-zones.ts:1585`) passes the real texture. Two paths can disagree.
- Exact fix: delete the wrapper (no live caller) or make it accept a texture argument and
  delegate faithfully.
- Regression scenario (positive): live path on clay_loam uses clay_loam bands.
- Regression scenario (negative): a sandy field must not get loam crusting loss.
- Re-verified: `timing-curves.ts:233-245` (source-verified) -- the wrapper still calls
  `crustingEmergenceLossFraction(rainMmSincePlanting, 'loam')` at `:244`, and grep finds no
  caller of `crustingStandFactor` outside its own definition.

---

## Enhancement pass summary

| ID | Severity | Disposition |
| --- | --- | --- |
| SP-01 | Medium | Invalidated -- `get_field_status` now surfaces `targetPlantsPerAcre` and the `establishment.populationFactor` block (`observability.ts:640-645`, `:1145-1150`). |
| SP-02 | Low | Confirmed -- fallback unchanged (`crop-interventions.ts:82-91`). |
| SP-03 | Low | Confirmed -- `SEEDEBED_ESTABLISHMENT_BONUS_PCT = 0.08` used as fraction (`:117`, `:121`, `:126`). |
| SP-04 | Low | Corrected -- hard gates confirmed, cited lines moved to `1168`/`1185`/`1204`. |
| SP-05 | Low | Confirmed -- deprecated wrapper hard-codes `'loam'` (`timing-curves.ts:244`) and has no caller. |
| NEW | -- | None added; no additional defect was found in the seedbed/population area that meets the evidence standard. |

Counts: confirmed 3, corrected 1, invalidated 1, new 0.
