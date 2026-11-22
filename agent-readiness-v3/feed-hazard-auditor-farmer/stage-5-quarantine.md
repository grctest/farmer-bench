# Stage 5 — Quarantine

## Intended behavior

The persona's whole edge is refusal: screen every ration and stored lot, quarantine suspect feed, dispose of it and source a safe replacement before health cuts compound. `lat.md/livestock-systems#Disease and health` has a genuine `herdQuarantined` movement gate for diseased animals, and `lat.md/crops#Forage enterprise` mints provenance-bearing hay/silage lots. The natural expectation is an equivalent **lot** hold/dispose/replace path for suspect feed.

## What works now

- Feed lots are real inventory objects: `get_inventory` returns `id/productId/quantity/unit/valueCents`, and `forage` bales mint ordinary `hay`/`silage` lots that ration paths consume (`lat.md/crops#Forage enterprise`, `src/farmbench/engine/forage.ts#baleForage`). `order_input` can order catalog feed (`product:'cattle-grain', quantity:2000` succeeded in the season probe and delivered a lot for feeding).
- Animal **herd** quarantine is real: `herdQuarantined` (`src/farmbench/engine/livestock-disease.ts`) and sale/movement gates (`src/farmbench/tools/livestock/registry-livestock-sales.ts:369`) exist, but they are out of this persona's feed-lot scope.
- `sample_lot` is exposed in `listTools()` and can persist evidence on a lot/field when a valid speciality programme is supplied (`src/farmbench/tools/registry/markets-specialty.ts:414-470`).

## What is broken or missing now

- **FH-6 (High): there is no feed-lot quarantine.** `listTools()` has no `quarantine*`, `hold_lot`, `discard_lot`, `dispose_feed` or replacement-sourcing tool. `sample_lot` is not one: its description is an identity-preservation sample requiring `programmeId`/`get_specialty_terms` (off-type, refuge, stewardship), and the probe returned:
  - `sample_lot {lotId:'L-001'}` → `UNKNOWN_PROGRAMME`, `enablingTool:'get_specialty_terms'`;
  - `sample_lot {lotId:'L-001', programmeId:'identity-preserved'}` → `UNKNOWN_PROGRAMME`.
  - Lot keys after the call were unchanged: `id, productId, quantity, unit, valueCents`. No hold, flag, disposal or replacement seam was created.
- Refusing a suspect ration is **not an action**: the agent can only choose not to call `manage_livestock action=feed`, and there is no persisted "suspect" state to make that refusal auditable or to block a later accidental feed. There is no `discard`/`replace` path that consumes the suspect lot and books a safe one.
- The `FEED_HAZARD_LOT` notice that would justify a hold is dead (stage 2), so even the advisory trigger for quarantine never fires.

## Exact fixes

1. Add a `manage_feed_safety` (or `manage_storage action=quarantine`) tool group with actions `sample` (mycotoxin/moisture assay into a persisted `lot.hazardAssay`), `hold` (set `lot.quarantined: true` so `feedLivestock` and `sell_spot` reject it), `dispose` (consume the lot and post the disposal cost) and `replace` (order a clean catalog lot with provenance).
2. Make `feedLivestock` and the elevator sale path refuse held lots with a coded result (`FEED_QUARANTINED` / `LOT_HELD`) rather than silently consuming them (`src/farmbench/tools/livestock/registry-livestock.ts:264-315`).
3. Reuse `sample_lot`'s evidence pattern but key it on a feed-safety programme (moisture/mycotoxin), not the IP-programme lookup at `src/farmbench/tools/registry/markets-specialty.ts:434-459`, so a generic stored grain lot can be screened without an identity-preserved contract.
4. Publish quarantined-lot ids in `buildObservation` alerts so the refusal is visible to the agent the next morning.
