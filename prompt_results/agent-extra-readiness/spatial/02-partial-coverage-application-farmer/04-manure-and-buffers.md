# Stage 4 — Manure and buffers

**Question:** driving `applyManureToZones`, does it follow the same partial-coverage rule, and
does `bufferMaskBlocked` keep setbacks from being spread even when the pass is partial?

**Docs read:** `lat.md/spatial-internals.md#Cell nutrient and spray health`,
`lat.md/tool-plumbing.md#Land and manure`, `lat.md/land-water.md#Water rights`,
`lat.md/compliance-trade.md#Application label checks`, `lat.md/invariants.md#Sensing, water,
waste, manure`.

## Live caller chain (source-verified)

```
scheduler/index.ts#runScheduler (:1167/:2661)
  -> crop-zone-commit.ts#applyZoneDECommit (:754; 'fertilize' + 'manure_soil' :1294–1366)
    -> crop-zone-commit.ts#applyPenManureZoneSpread (:177–203)
      -> engine/grazing.ts#penManureZoneSpread (:689–775)
    -> spatial-nutrients-spray-health.ts#applyManureToZones (:1003–1118)
       -> manureSetbackCheck / manureIncorporationTiming / isWithinProvisionalWinterManureBan
       -> applyNutrientFlux on target zones only
```

The public `apply_manure` tool (`tools/registry/manure.ts#manureToolEntries`, order 19) is a
separate whole-field path that also applies a reduced-efficacy, recorded breach
(manure.ts:559–675).

## What works

- Partial coverage is respected at zone granularity: `applyManureToZones` uses
  `coverageCappedRate(input.manureKg, input.workedFraction)` (`:1031`) and applies scaled
  N/P/K only to `targetZoneIds` (`:1081–1096`), with a provisional `+0.02` organic-matter
  point per pass on covered zones. `targetAcres`/`fieldAcres` come from order/field truth
  (`crop-zone-commit.ts:1331–1333`).
- Setback/winter/incorporation losses are priced: `efficacyFactor =
  setback.efficacyFactor * timing.efficacyFactor * (winterBan ? 0.5 : 1)` (`:1060–1061`)
  and the response reports `setbackBreach`, `winterBan`, `efficacyFactor` (`:1111–1117`).
  The whole-field tool mirrors this and records a violation (`manure.ts:590–592,673–675`).
- Bounds are validated: `assertManureApplicationRecords` enforces mass conservation in
  `engine/state/manure-invariants.ts` (`lat.md/invariants.md`).

## What is broken or missing

- **Setbacks do not block the spread.** On breach, `applyManureToZones` still calls
  `applyNutrientFlux` for the target zone with a reduced (not zero) application; the breach
  is only a returned flag (`:1042–1061`, `:1081–1096`, `:1114`). The public tool likewise
  says "unsafe applications are allowed at reduced efficacy and recorded for inspection"
  (`manure.ts#manureToolEntries` description, :846). `lat.md/spatial-internals.md#Cell nutrient
  and spray health` claims `bufferMaskBlocked` "enforces setbacks", but it is not invoked
  anywhere in `src/farmbench`. The docs are internally split: `lat.md/environmental-systems.md#Manure
  application` describes `manureSetbackCheck` as "free will with fines: a breach stays committable
  but cuts efficacy and records a violation for the inspection lottery" — so the "enforces setbacks"
  wording in `spatial-internals.md` is not the live contract.
- **`bufferMaskBlocked` has no live caller.** Defined at
  `spatial-nutrients-spray-health.ts#bufferMaskBlocked` (`:991–998`), its only source
  references are its own definition; the only executable callers are
  `tests/unit/engine/spatial-nutrients-spray-health.test.ts:334–336`. It also fails open:
  `undefined` distance returns `false` (`:996`), so unknown geometry is treated as compliant.
- **Unknown manure species throws a `TypeError`** rather than a domain validation error
  (`applyManureToZones`, `:1039–1041`), which `tools/tool-codes.ts#classifyToolError` maps to
  `HARNESS_ERROR` at the tool boundary (a harness fault, not an agent rejection).
- The same rate-cap no-op as stage 3 applies: `effectData['workedFraction']` is the only
  source for manure's partial fraction (`crop-zone-commit.ts:1338–1340`), and no tool sets it.

## Fix

- In `spatial-nutrients-spray-health.ts#applyManureToZones`, call `bufferMaskBlocked` for
  each target zone/cell using state-derived `distanceToWaterM`/`distanceToWellM`/
  `distanceToHouseM` and the label/field setback; refuse the application with a registered
  domain code `SETBACK_BREACH` (add it to `tools/tool-codes.ts`) instead of only reducing
  efficacy. Keep the efficacy penalty for compliant-but-marginal cases.
- Make `bufferMaskBlocked` treat `undefined` distance as a validation error (`RangeError`
  or a domain code), not `false`, and remove the test-only status by wiring it into the
  spray path too (see `05-spray-damage-and-pests.md`).
- Replace the unknown-species `TypeError` with a `FarmBenchValidationError`/domain code so
  it is classified as a rejection, not a harness fault.

**Evidence:** source-verified; no runtime probe (see README).
