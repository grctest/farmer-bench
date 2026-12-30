# 1. Identity and profile (`crow`)

## Verdict

**Fully functional** (source-verified). The `crow` profile matches the prompt exactly, is published to providers and bounded by hard caps.

## Evidence matrix

| Claim | Value found | Source symbol | Evidence class |
|---|---|---|---|
| Species id/name | `crow` / `Crows` | `wildlife.ts#WILDLIFE_PROFILES.crow` (:53) | source-verified |
| Host crops | `corn`, `corn_early`, `soybean`, `sunflower` | same (:54) | source-verified |
| Peak day | 200 | same (:57) | source-verified |
| Spread | 100 | same (:58) | source-verified |
| Active days | 40–260 (`vulnerableFromDay`/`vulnerableToDay`) | same (:59–60) | source-verified |
| Damage | 0.025 animal-day | same (:61) | source-verified |
| Damage cap | `MAX_WILDLIFE_DAMAGE_SHARE = 0.18` | `wildlife.ts:189` | source-verified |
| Crop value | `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE = 100_000` | `wildlife.ts:192` | source-verified |
| Control cap | `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` | `wildlife.ts:174` | source-verified |
| Observation cap | `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` | `wildlife.ts:177` | source-verified |
| Staleness | `WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30` | `wildlife.ts:183` | source-verified |
| Cap enforcement | `invariants-extra.ts:618–648` throws on over-cap or malformed records | source-verified |
| Provider discovery | top-level `wildlife` block (controls, species incl. `economicThreshold`, `flockPhase`, caps) | `observe.ts:869–900` | source-verified |

## Trace

- **Exposed**: one registry entry per tool (`registry/wildlife.ts`); `TOOL_REGISTRY` in `tools/registry.ts:156` spreads `wildlifeToolEntries`; `TOOL_BY_NAME` throws on duplicates. Phase `M/A/E` normalised through `PHASE_CODES` (`registry-types.ts#isToolAvailableInPhase`). The top-level observation publishes id, name, crops, peak/spread, window, damage, breakeven threshold, `flockPhase`, caps and crop value.
- **Reachable**: no `available` predicate or `prerequisite` on the three entries; any planted field id from `state.fields` reaches them; phases outside M/A/E refuse with the standard phase gate.
- **Executed / Effective / Observable**: see stages 3–6.
- **Settled**: constants only; no ledger.
- **Repeatable**: `crow` is a plain compiled constant, identical across seeds and years.

## Findings

- [WLD-CROW-04](../findings-and-fixes.md) (Medium): the published 40–260 window is structurally narrower in effect (100–260) because the band is zero before day 100.
- [WLD-CROW-06](../findings-and-fixes.md) (Low): `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` can never bind with four control products and duplicate rejection.
