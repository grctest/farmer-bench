# Stage 6 - Digestate

Does returned digestate change soil nutrient state?

## Design intent

- `lat.md/crops.md#Nutrients and fertilizer` - `src/farmbench/engine/soil.ts#applyNutrients` and `#applyLime` mutate soil; that is the live nutrient authority.
- `lat.md/environmental-systems.md#Manure application` - manure application is governed by `manureSetbackCheck`, `manureWinterSpreadAssessment`, `manureIncorporationTiming`, `manureVarianceActive` and `calculateManureNutrients`; the tool never computes its own setback, winter date or MMP threshold.
- `lat.md/enterprise-economics.md#Diversified enterprises` - `applyDigestate` returns nutrients through the soil path.

## Live trace

Tool `apply_digestate` (`src/farmbench/tools/registry/diversification.ts:381-420`) -> `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` (`:1551-1659`):

- gates: a digester exists (`:1556-1562`), field exists (`:1563-1565`), field is not an energy site (`:1566-1568`), once per field per day (`:1569-1583`), a positive digestate lot exists (`:1584-1594`, `NO_DIGESTATE_INPUT`);
- `appliedKg = min(lot.quantity, max(1, round(field.acres)))` (`:1595-1598`) - one kg per acre per day;
- inventory value consumed pro rata and posted `fertilizer`/`inventory` (`:1599-1627`);
- `nitrogenKgHa = Math.max(1, Math.round(appliedKg * 0.075))` (`:1628`);
- `applyNutrients(field.soil, { nitrogenKgHa })` (`:1632`) plus residue (`:1633`) and day stamps (`:1634-1635`).

## Probe (seed 1)

40-acre field `F-001`, 40 kg applied:

```
{"tool":"apply_digestate","ok":true,"code":"OK",
 "data":{"fieldId":"F-001","digestateLotId":"DIGESTATE-DIGESTER-0-1-0",
         "digestateKg":40,"consumedValueCents":80,"nitrogenKgHa":3,
         "lastDigestateDay":1,"lastDigestateYearIndex":0}}
{"soilNitrogenBefore":95,"soilNitrogenAfter":98,
 "nitrateBefore":55,"nitrateAfter":58,
 "ammoniumBefore":40,"ammoniumAfter":40}
```

The soil write is real: `applyNutrients` -> `applyNutrientFlux` (`src/farmbench/engine/soil.ts:690-808`) raises `nitrogenKgHa` and `nitrateNitrogenKgHa`, and the crop uptake path reads those pools (`lat.md/crop-operations.md#Nutrient uptake and settlement`).

## Verdict

**Works** as a real, persisted soil-N mutation - the suspected "no real soil effect" seam is refuted.

## What is broken or missing

1. **Rule bypass** (BR-08): unlike `apply_manure`, `applyDigestate` never calls `manureSetbackCheck`, `manureWinterSpreadAssessment`, `manureIncorporationTiming` or `manureVarianceActive`. Digestate can be spread without setbacks, during the winter ban window and without incorporation, while the manure path refuses or discounts the same act.
2. Only nitrogen is returned; the digestate's P and K are discarded, and no organic matter is added.
3. The 0.075 N factor is an untagged literal with a `max(1, ...)` floor that turns a 1 kg application into 1 kg N/ha (13x the nominal ratio) - no provisional-register row or source citation.
4. One kg per acre per day and one application per field per day bound the effect; the lot's remaining value is inert until applied.
5. After the digester is retired the lot cannot be applied at all (probe: `PRECONDITION_FAILED`, `enablingTool: 'build_digester'`) - see BR-12.

## Fix

- Route digestate through the same application authority as manure (setback, winter, incorporation, variance), or publish an explicit exemption with a reason.
- Add P/K (and organic matter) from a digestate profile with provenance; replace the literal with a published `DIGESTATE_NITROGEN_KG_PER_KG` constant and drop the `max(1, ...)` floor.
- Let remaining digestate be applied after retirement.
