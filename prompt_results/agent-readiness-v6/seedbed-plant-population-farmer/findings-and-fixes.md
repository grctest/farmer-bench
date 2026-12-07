# Findings and fixes -- seedbed and plant-population farmer

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed. Counts: 0 Critical, 0 High, 1 Medium, 4 Low.

---

## SP-01 (Medium) -- Population target is not surfaced by `get_field_status`

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/observability.ts` (`get_field_status`) versus
  `#get_replant_advice` (`:2729`, `stand?.targetPlantsPerAcre`).
- Why: the stand persists `targetPlantsPerAcre` (`src/farmbench/engine/crop-completion.ts:1119`)
  and replant advice reads it, but `get_field_status` has no target-population readout (grep
  over `src/farmbench` finds `targetPopulationPerAcre`/`targetPlantsPerAcre` only in the
  planting, zones, completion, scheduler and verification modules). The agent must know to
  call a second tool to see its own target, which is avoidable friction for an
  establishment-focused strategy.
- Exact fix: add `targetPlantsPerAcre` and `populationFactor` to the `get_field_status` stand
  block in `observability.ts`, sourced from the persisted stand.
- Regression scenario (positive): plant with a target, then `get_field_status` shows the
  target and the realised population factor.
- Regression scenario (negative): a field with no stand must show `null`, not a fabricated
  target.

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
