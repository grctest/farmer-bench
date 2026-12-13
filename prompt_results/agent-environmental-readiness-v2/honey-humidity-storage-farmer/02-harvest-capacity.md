# Stage 2 - Harvest capacity: is extraction capacity real?

Verdict: **WORKS**.

## Evidence

- `harvestCapacity` (`apiary-quality.ts` 913-945) takes the honey pile and
  booked extraction/storage ceilings, returns `harvestableKg = min(honeyKg,
  extraction, storage)`, and flags which ceiling binds.
- `harvestApiaryHoney` (`registry-apiary-harvest.ts` 62-441) uses it with the
  seam capacities plus one default for unbooked colonies (`143-179`), refuses
  a zero-capacity attempt (`180-193`), converts kg to whole pounds
  (`194-195`), prices extraction labour through
  `apiaryExtractionLabour`/`HONEY_EXTRACTION_KG_PER_WORKER_DAY`
  (`apiary-quality.ts` 16-17, 183-240), and leaves unharvested honey in the
  supers (`registry-apiary-harvest.ts` 427).
- `manage_bees action=extraction` (`registry-livestock-bees-actions.ts`
  1434-1472) is an explicit advisory quote (`advisoryOnly: true`,
  `mintsLot: false`) that points to `harvest` as the state-changing path.
- Capacity can be raised through `manage_bees action=stand_upkeep`
  (`registry-apiary-upkeep.ts` 324-446), which charges a fee and books extra
  extraction/storage kg on the colony seam.

## Notes

- Unbooked colonies share a single farm-wide default (200 kg extraction /
  500 kg storage), not a per-colony default
  (`registry-apiary-harvest.ts` 146-177; `apiary-quality.ts` 19-26). This is
  documented as intended in `lat.md/livestock.md` 51, but an agent with many
  unbooked colonies will hit it early.
- The harvest is once per apiary day and evening-only
  (`registry-apiary-harvest.ts` 68-92).

No broken wiring was found in this stage.
