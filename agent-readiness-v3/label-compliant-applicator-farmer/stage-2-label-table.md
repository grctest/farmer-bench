# Stage 2 - Label table: are product labels available as data?

## Intended behavior

`lat.md/compliance-trade#Application label checks` says `CROP_PROTECTION_LABELS` holds the label table and `checkApplicationLabel` is the single gate; `lat.md/compliance-trade#Documents and label constraints` says `getDocument` resolves reference documents and `countDocumentWords` enforces bounds. The persona reads every label before the tank is filled.

## What works now

- The engine table is complete and typed: `CROP_PROTECTION_LABELS` (`src/farmbench/engine/application-constraints.ts:515-588`) publishes five SKUs with `maxRateLPerAcre`, `phiDays`, `maxWindMs`, `bloomRestricted`, `rainfastHours`, `bufferM`, `stageCutoffStage`, `plantBackDays`, annual cap, temperature band, and `restrictedUse`; `fungicide-blight` additionally carries `crops: ['potato']` and `stageWindow: ['vegetative','flowering']`.
- `protectionProductLabel` (`:623-659`) converts a provisional catalog label into the full `ProductLabel` the checker consumes, including a fixed 12-hour REI.
- The catalog product records carry *provisional* notes with some label hints (e.g. `crop_protection.json`: "label rate 1.5 L/ac. Requires sprayer_applicator cert and 12h REI"; `fungicide-blight`: potato only, 7-day PHI, 20m buffer). An agent can `order_input` any of these SKUs by id.

## What is broken or missing now

- **No public tool returns the label table.** The 401-tool registry has no `get_label`, `get_crop_protection_labels`, or similar. A seed-1 probe calling `get_crop_protection_labels` returned `UNKNOWN_TOOL`.
- `get_document` is a stub: its handler returns `` `document ${id}` `` for any id (`src/farmbench/tools/registry/documents.ts:14-25`). Probe: `get_document({id:'DOC-001'})` -> `{"id":"DOC-001","text":"document DOC-001"}` and `get_document({id:'herbicide-broadleaf'})` -> `{"id":"herbicide-broadleaf","text":"document herbicide-broadleaf"}`. The real catalog documents (`documents.json` lease and insurance rows) are never read, and no label text is available.
- `get_input_market` returned `{"available":0,"discountCents":0}` in the probe, so it does not surface product metadata or label notes either.
- The two authorities disagree: catalog `herbicide-broadleaf` notes say "label rate 1.5 L/ac" while `CROP_PROTECTION_LABELS['herbicide-broadleaf'].maxRateLPerAcre` is 2.5; notes say the broadleaf product requires certification but only `insecticide-generic` sets `restrictedUse: true` (`:558`). An agent following catalog notes would be wrong about both.
- `REI_OVERRIDE_MODES` is published in `src/farmbench/engine/state/foundation-seams.ts:99` (the prompt's `application-constraints.ts#REI_OVERRIDE_MODES` citation is stale; the symbol is not in that file) and has no callers.

## Exact fixes

1. Add a read-only tool `get_crop_protection_label` that resolves a product id through `CROP_PROTECTION_LABELS` + `protectionProductLabel` and returns every published limit plus `CROP_STAGE_LADDER` and the REI mode enum; register it in `src/farmbench/tools/registry/documents.ts` or a new label domain, phase `*`.
2. Replace the `get_document` stub with `getDocument(state, id)` from `src/farmbench/catalog/documents.ts`, returning `NOT_FOUND` with an enabling tool for unknown ids; this also makes the catalog lease/insurance documents reachable.
3. Either expose the label on each `get_input_market` product row or delete the conflicting "label rate" text from `catalog/data/products/crop_protection.json` and point agents at the new tool.
4. Set `restrictedUse` consistently with catalog notes, or change the notes to match the table; add a catalog cross-reference check so the two cannot drift again.
