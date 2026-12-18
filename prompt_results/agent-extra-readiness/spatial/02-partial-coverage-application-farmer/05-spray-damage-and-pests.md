# Stage 5 — Spray damage and pests

**Question:** does `sprayDamageForDeposit` burn only the over-sprayed zone, and does pest
pressure move to neighbouring zones rather than vanish?

**Docs read:** `lat.md/spatial-internals.md#Cell nutrient and spray health`,
`lat.md/precision-agronomy.md#Pest pressure`,
`lat.md/crop-operations.md#Field spray efficacy and over-application`.

## Live caller chain (source-verified)

```
Zone path:
scheduler/index.ts#runScheduler (:1167/:2661)
  -> crop-zone-commit.ts#applyZoneDECommit (:754; case 'spray' :1434–1494)
    -> spatial-nutrients-spray-health.ts#applySprayToZones (:811–928)
       -> sprayOutcomeForCell (:708–789) -> sprayDamageForDeposit (:671–695)
       -> resistanceFactorAfterSpray / sprayerCoverageFactor / subLabelRateOutcome
    -> writeZonePlots (:1608) persists zone.sprayDamage, weedSeedbank, resistance
    -> field-zones.ts#rollupZoneScalars (:291) weights zone.sprayDamage into field truth
Whole-field path:
engine/crop-operations.ts#applySprayWorkOrder -> sprayDamageForDeposit (:1177)
Pest path:
crop-zone-commit.ts#applySpilloverProducer (:1744–1787) -> spreadPestZoneToZone (:1233–1252)
```

`applySpilloverProducer` is returned by every D/E zone commit (`crop-zone-commit.ts:1273,
1284, 1361, 1387, 1432, 1494, …`), so it is live on the settlement path whenever a zoned
field has at least two zones.

## What works

- Over-rate damage stays local: `sprayDamageForDeposit` burns only when
  `deposit / labelMax > SPRAY_OVER_RATE_TRIGGER` (1.5) and caps at `SPRAY_DAMAGE_CAP` (0.5)
  (`:671–695`); `applySprayToZones` writes the result onto the **target zone only**
  (`:835–885`), leaving non-target zones untouched. The whole-field path uses the same
  function (`crop-operations.ts:1177`).
- Zone spray damage is not cosmetic: `field-zones.ts#rollupZoneScalars` acre-weights
  `zone.sprayDamage` into field `sprayDamage` (`:291`), which `engine/agronomy.ts:1832` uses
  as a yield factor, and `engine/zone-observability.ts:595–610` raises a zone stress alert.
- Pest pressure does propagate: `spreadPestZoneToZone` returns a capped per-tick hazard
  (`INTER_ZONE_SPILLOVER_CAP = 0.05`, `:1233–1252`) and `applySpilloverProducer` applies it
  pairwise to every `(other -> zone)` from `deterministicDraw01` draws, updating `pestLevel`
  and `diseaseLevel` on each zone (`:1755–1786`). Zone stand quality reads these levels
  (`crop-zones.ts` / `grid-tick.ts#pestPressure`, :962–977).

## What is broken or missing

- **Pest spillover is additive, not a transfer.** `spreadPestZoneToZone` only increases the
  destination pressure (`to + hazard*draw*10`, `:1250–1251`); the source zone's `pestLevel`/
  `diseaseLevel` is never debited. Total field pressure therefore inflates on each commit
  (bounded by the cap) instead of moving. `windAlignment01` is hard-coded to `0.5` for both
  pest and disease in `applySpilloverProducer` (`:1766,1775`), so live wind direction/alignment
  never affects where pressure spreads.
- **`zoneLabelCheck` has no live caller.** Defined at `spatial-nutrients-spray-health.ts#zoneLabelCheck`
  (`:933–988`), it appears only in `tools/input-schema-fallbacks.json` as an argument-name
  artifact; the actual zone spray booking gate is `tools/work-order-label-checks.ts` via
  `createSprayWorkOrder` (`lat.md/tool-domains.md#Work-order tools`). Either wire it or retire
  the published helper.
- **Zone spray damage ignores drift** because the commit call at
  `crop-zone-commit.ts:1445–1454` passes neither `windMs` nor `driftLossFactor`, so
  `sprayDriftTransport` (`:600–643`) is not used there; see `06-weather-coupling.md`.
- `sprayDepositLPerAcre`, `moaForProduct`, `sprayOutcomeForCell` are live only inside
  `applySprayToZones` (`:721,854,888,917,837`); that is a real caller chain, not a defect.

## Fix

- Change `spreadPestZoneToZone` to return a transfer pair (destination gain **and** source
  debit) or have `applySpilloverProducer` subtract the realised hazard from `other` in the
  same pass; pass `windAlignment01` from `fieldWeather`/`weatherForField` wind direction
  relative to the source-to-destination bearing instead of `0.5`.
- Wire `zoneLabelCheck` into `createSprayWorkOrder` or remove it and its fallback argument
  key, and update `lat.md/spatial-internals.md#Cell nutrient and spray health` accordingly.
- Thread wind/drift into the zone spray commit (stage 6) so the local burn reflects drift.

**Evidence:** source-verified; no runtime probe (see README).
