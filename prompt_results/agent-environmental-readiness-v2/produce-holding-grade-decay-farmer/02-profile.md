# Stage 2 - Profile

Does `produceHoldingProfileForCrop` select the right decay curve from the catalog rather
than a caller label?

**Verdict: YES.** The profile is resolved from the loaded grain-handling catalog by crop id
and a `produce` handling class; no caller argument selects it.

## Source path

`src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop` (lines 714-722):

```
const profile = grainHandlingCatalog.profiles.find(
  (candidate) =>
    candidate.crop_id === cropId && candidate.handling_class === 'produce',
);
return profile as ProduceHoldingProfile | undefined;
```

The profile type (lines 692-711) carries `short_term_holding_hours`,
`safe_storage_temperature_c`, `safe_storage_relative_humidity_pct` and
`ideal_harvest_moisture_pct` from the catalog data
(`src/farmbench/catalog/data/grain-handling.json` and
`src/farmbench/catalog/data/grain-handling/receiving.json`).

## What works

- Identity is the lot's own `productId`/`storageQuality.cropId`, never a caller label:
  the Night pass calls it with `quality.cropId ?? lot.productId`
  (`advanceStoredCropQuality`, lines 1367-1371) and `hold_produce` with `lot.productId`.
- A non-produce crop gets `NON_PRODUCE_CROP` from the tool before any record is written.
- The pumpkin band is explicit: `produceHoldingLoss` carries a named sub-10 C
  chilling-injury share (`PUMPKIN_CHILLING_INJURY_MAX_C = 10`, lines 743-799) so a warm
  catalog midpoint cannot hide chilling.

## What is weak

- The catalog is a module-level import in this file; a run with a different catalog
  instance still resolves the same shipped profiles. That is consistent with other
  catalog readers, but it means the profile is not per-run state.
- `produceHoldingProfileForCrop` is also the gate for `store_root_crop`-style holding in
  `hold_produce`; crops without a produce profile cannot record holding conditions at all,
  even if they are perishable (e.g. a fruit handled as `root`).

## References

- Design intent: `lat.md/crops.md#Crop quality and rotation memory`.
- Source: `src/farmbench/engine/crop-quality.ts#produceHoldingProfileForCrop`,
  `src/farmbench/catalog/grain-handling.ts`.
