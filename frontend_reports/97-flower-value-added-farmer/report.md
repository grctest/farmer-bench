# The flower value-added farmer (bouquets, wreaths, dried stems)

## Verdict
Needs core work: bouquet, wreath, dried-stem, packaging, and flower finished-good product ids do not exist in core, so no UI can complete the described value-added flower chain; More tools now reaches the generic value-added tools and Records supplies lot ids, but Manual can still only run generic `processed_*` batches.

## Player loop
Harvest cut stems as raw lots, build postharvest and processing lines, batch stems into bouquets and wreaths, dry stems into shelf-stable products, track dated shelf life and one-time spoilage, package and sell finished goods through direct/specialty outlets, and reconcile lineage and withdrawal state. The edge is extending stem value and shelf life, so raw lots must be consumed once, finished lots minted with positive quantity, and spoilage impossible to bypass.

## Required actions
- Orient: `get_value_added_status`, `get_postharvest_status`, `get_observation`, `get_profit_levers`, `get_upcoming_obligations`.
- Raw supply: `harvest_field`, `process_harvest_lot`.
- Capital lines: `build_postharvest_line`, `build_processing_line`.
- Batch: `process_value_added_batch` (`rawInputProductId`, yield ratio, integer kg, batch count).
- Shelf life/packaging: Night processing via `end_phase`; `get_value_added_status`.
- Sell: `sell_direct`, `sell_product` for `processed_*` lots.
- Lineage/compliance: `record_chain_audit`, `sample_lot`, `get_lot_provenance`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Raw stem supply | Partial — harvest is Guided; `process_harvest_lot` via More tools | Yes | Job only | No flower raw-input product identity or stem unit in the form |
| Build lines | Partial (More tools) | Yes | Job only | Line/product ids are typed; no line catalog, capacity, or capital preview |
| Batch bouquet/wreath/dry | Partial (More tools) | Yes | Job only | Lot picker now exists; no batch builder, yield preview or flower outputs |
| Shelf life / spoilage | Partial (More tools `get_value_added_status`) | Read-only → Inbox | Job only | No expiry countdown, spoilage card, or warning in Guided |
| Finished-good sale | Partial — "Sell product" | Yes | Job only | Product picker is the catalog product list, which has no processed flower rows (core VA-06) |
| Lineage / traceability | Partial (More tools) | Yes | Job only | Lineage is a raw tool result, not a lot drawer |
| Packaging | None | Not exposed as a distinct action | Job only | Packaging state is engine-only (core VA-04) |
| Alerts | Partial — Journal alerts tab | Yes | None | Value-added alerts are not categorised as such in the journal |

## Critical gaps
1. **Core cannot name a flower finished good.** `PROCESSING_LINES` prices are in-code with no catalog `processed_*` rows (VA-06), so the product picker and sale gate cannot select a bouquet, wreath, or dried-stem product. This is the verdict driver and is out of frontend scope.
2. **No value-added desk.** Guided Farm has no line, batch, shelf-life, packaging, or provenance flow; More tools opens the individual generic forms (`action-catalog.ts:42-338`, `:624-640`).
3. **Lot and product identity is still incomplete.** Inventory is aggregated by product+unit (`observation.ts:113-148`); `lotId` and `lineId` inputs now get pickers from Records, but `rawInputProductId` has no entity option (`entity-options.ts:69-97`).
4. **Shelf life and spoilage are invisible until they bite.** The only readout is a read-only tool result in the Inbox; there is no expiry badge on lots or pending-expiry alert in Guided.
5. **Sale gates are opaque.** Traceability, spoilage, and withdrawal blocks are only discovered on submit.

## Recommended UX
- Add a **Value-added desk** to Guided Farm: line cards (kind, daily capacity, labour/energy rate, installed capital), a raw-lot list, a batch builder with yield preview and batch-count bound, and a finished-goods table (product, grade, expiry, spoilage, traceability, value).
- Add buttons for existing tools: Build line, Run batch, Hold/chill, Sell finished good, Show provenance, Record chain audit.
- Show **shelf-life badges** on every lot row and a "pending expiry" alert linked to the spoilage-prone lots.
- Replace free-text ids with pickers for `lotId`, `lineId`, `rawInputProductId`, and `productId` sourced from live lots and lines, not the static catalog.
- Add a **provenance drawer** on a finished lot that resolves `processedFromLotId` back to the raw stem lot.
- Surface sale-gate reasons (spoiled, untraceable, withdrawal active) before submit.

## Priority
- **P0 (core):** flower raw-input alias, bouquet/wreath/dried product ids, packaging state, and catalog rows for the processing lines.
- **P1:** value-added desk, lot/product pickers, expiry badges.
- **P2:** provenance drawer and line economics.

## Acceptance script
1. Start a 365-day farm, plant a flower crop, and harvest it.
2. Open Manual mode and run `process_harvest_lot` on the flower lot.
3. Run `build_postharvest_line` and `build_processing_line`. Confirm ids are typed and no capacity/capital preview exists.
4. Open `process_value_added_batch` and try to name a bouquet/wreath/dried product. Confirm no such product exists in the picker and only generic processed ids are possible.
5. Run `get_value_added_status`. Confirm shelf life and spoilage appear only as an Inbox entry.
6. Try to sell the processed lot through `sell_product`. Confirm the processed product is not offered by the catalog picker.
7. Run `get_lot_provenance` on the finished lot and confirm the lineage is only raw text.
8. Advance several days and confirm spoilage surfaces only through alerts/inbox, with no expiry badge anywhere.

## Core dependencies (out of scope)
- **VA-06:** `PROCESSING_LINES` prices are in-code with no catalog `processed_*` rows for flower products.
- **VA-04 (half resolved):** packaging exists in the engine but the tool passes only four args; packaging state has no live UI effect.
- **AUD-02:** no flower heat branch in the calibrated grade rule.
- Any missing flower raw-input alias, yield ratio, shelf-life rule, sale gate, or NAV line must be added in `src/farmbench`.

## Post-pass update
- **What changed since the first pass:** the Shop now opens (seeds/inputs/animals/equipment/people), More tools reaches the value-added, postharvest and provenance tools, Records/entity pickers supply lot and line ids, and the crew panel and seed entry exist. **The verdict did not move**: VA-06 still means there is no flower finished-good product to name.
- **What still blocks it:** *Frontend-fixable:* value-added desk, expiry badges, `rawInputProductId` picker, provenance drawer, pre-submit gate reasons. *Core dependencies:* VA-06 flower product ids, VA-04 packaging state, AUD-02 flower heat quality, and the flower raw-input/yield/shelf-life rules.
