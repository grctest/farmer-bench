# Stage 4 — Mowing blackout (bloom calendar)

## Intent

`lat.md/land-water.md` and `lat.md/catalog-domains.md` intend that mowing a field in bloom blackouts nectar and reduces honey gain.

## Verified implementation

- The blackout mechanic is live: `bloomBonusForField` checks `cutOrdinal` against `clockOrdinal` within 45 days and returns `FORAGE_DEARTH_FLOOR` (`apiary-quality.ts:764-775`); `bees.ts:1069-1077` supplies the field's `lastForageCutDay` and the tick drains colony health on dearth (`:1126-1134`). `source-verified`.
- The stamp is written only by `manage_field action=cut` (`tools/registry/field-work.ts:1237-1239`) and `engine/forage.ts:376`. `source-verified`.

## Verdict

**Partial — broken reachability (F1, MEDIUM).** `action === 'cut'` gates on `pastureAcres > 0` and `standingKgHa × pastureAcres × 0.8 >= 100` (`field-work.ts:1201-1209`). A pure blooming cash crop (canola, sunflower, potato) has `pastureAcres = 0`, so the agent cannot mow it — even though `BLOOM_CROPS` accepts those ids. No `mow_bloom` action or work-order completion writes the stamp.

## Fix

Add `manage_field action=mow_bloom` that stamps `lastForageCutDay` for any field with a standing blooming crop and posts the same nectar consequence, or let `terminate`/`mulch` work orders write the stamp on completion.
