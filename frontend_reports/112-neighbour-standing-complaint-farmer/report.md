# The neighbour-standing complaint farmer

## Verdict
**Playable with manual fallback.** Neighbour ids now populate the universal records directory and feed `neighbour_id` pickers, donation has an inventory-lot picker, equipment sharing can name both a neighbour and a machine, and every available community/drift tool appears in More Tools and Manual. The standing loop is executable, but there is still no Community card and drift risk is not shown where spraying happens.

## Player loop
1. Read neighbours, standing bands, complaint counts and today's drift risk before spraying.
2. Spray only when wind, buffer and crop adjacency keep drift-complaint risk acceptable; a drift event records one complaint.
3. Watch complaint notices and respond to each one, paying the mitigation cost that restores bounded standing.
4. Repair standing through the donation outlet (unsellable or surplus lots), neighbour trade and shared equipment.
5. Keep a sale outlet open; a neighbour sale block prices or refuses direct and co-op sales.
6. Advance the phase, repeat, and carry standing into the next season.

## Required actions
- Orientation: `get_community`, `get_reputation`, `get_drift_risk`, `get_field_status`, `get_inventory`.
- Field work: `spray_field` (product, rate, machine/operator), `harvest_field`.
- Complaint handling: `respond_to_complaint` (complaint notice id plus neighbour id).
- Standing repair: `donate`, `trade_with_neighbour`, `share_equipment`, `return_equipment`.
- Sale/outlet: `sell_product`, `deliver_to_coop`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
Neighbours are part of FarmState (`state.neighbours`), so the records walk emits kind `neighbour` and `entity-options.ts` supplies `NeighbourId`/`neighbour_id` pickers; inventory lots supply `lotId`, and machines supply `machineId` (`records.ts:135-184`; `entity-options.ts:41-98`). The reputation graph is a skipped key (`records.ts:15-29`), so counterparty ids still have no picker. Every available tool is in More Tools (`GameScreen.tsx:816-824`).

| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Read neighbours/standing (`get_community`) | Partial - More Tools read | Yes - no args | Generic job only | No neighbour or standing panel; output is Inbox text |
| Read counterparty score (`get_reputation`) | Partial - More Tools | Partial - free-text `id`; no counterparty records | Generic job only | No counterparty list, score band or multiplier display |
| Pre-spray drift risk (`get_drift_risk`) | Partial - separate More Tools read | Yes - field/crop pickers | Generic job only | The spray dialog shows no drift risk, buffer or spray-window warning |
| Spray (`spray_field`) | Covered | Yes | Generic job only | Neighbours and wind exposure are invisible at confirmation |
| Respond to complaint (`respond_to_complaint`) | Partial - specialist dialog | Yes - neighbour picker; notice id may be typed | Generic job only | No complaint card or mitigation-cost preview |
| Donate a lot (`donate`) | Partial - specialist dialog | Yes - lot picker, recipient text | Generic job only | No donation intake or standing preview |
| Share/return equipment (`share_equipment`, `return_equipment`) | Partial | Yes - neighbour and machine pickers | Generic job only | No loan or due-day view |
| Trade with neighbour (`trade_with_neighbour`) | Partial | Yes - neighbour picker | Generic job only | No trade preview |
| Sell/deliver (`sell_product`, `deliver_to_coop`) | Partial - sell only | Yes | Generic job only | Sale-block reason and remediation tool are not shown |

## Critical gaps
1. **No community surface.** Guided's HUD shows money and weather only (`farm-summary.tsx:44-70`), and `get_community`, `get_reputation` and `get_drift_risk` are generic More Tools reads whose output lands in the Journal inbox as text.
2. **Counterparty reputation is not in the directory.** `collectEntityRecords` skips the `reputation` key (`records.ts:15-29`), so `counterpartyId` and `get_reputation`'s `id` get no picker; only free text works.
3. **Complaint notices are not in the directory.** `notices` is also skipped (`records.ts:15-29`), so a complaint-notice id cannot be picked; it must be typed if the tool requires one.
4. **Manual's stage gate still blocks.** A required entity key with zero options cannot be staged even though SchemaForm renders a text input (`tool-schema.ts:106-108`; `schema-form.tsx:732-754`).
5. **Drift risk is not in the spray flow.** The spray dialog collects field, machine and operator only; `get_drift_risk` must be opened separately, and no buffer or spray-window warning appears at confirmation.
6. **Complaint evidence is plain text.** Alerts render as unstructured lines (`journal-panel.tsx:243-259`), and alert-derived suggestions still carry no `actionId` (`suggestions.ts:71-83`), so they cannot open a remediation action.
7. **No standing, donation or loan feedback.** There is no donation intake/standing preview, no equipment loan due-day view, and no sale-block banner naming the enabling tool.
8. **The records directory is bounded.** At 800 records, depth 8 and 200 per array (`records.ts:10-13`), later neighbours or lots can be truncated in a large state.

## Recommended UX
1. Add a **Community** card to Guided Farm: one row per neighbour with standing band, complaints, sale-block state, today's drift risk and buttons Respond, Donate, Share equipment and Trade.
2. Include counterparties, complaint notices, equipment loans and inventory lots in the records directory (or add dedicated lists) and map them to the ids the tools use.
3. Put a drift-risk badge and spray-window status in the Guided spray dialog, with a named-risk confirmation instead of a silent submission.
4. Render complaint notices as journal cards with a Respond button and a mitigation-cost/standing preview.
5. Show a sale-block banner on any refused sale with the specific enabling tool and a one-click remediation.
6. Keep the Manual text fallback but relax the stage gate when the form has rendered an input for a required entity key.
7. Give the AI cockpit a persona/strategy brief field and a live tool-decision feed.

## Priority
P2 - the relationship loop is manually playable; the remaining work is the community surface and feedback, not tool reachability.

## Acceptance script
1. Start a fixed-seed, 365-day farm in Guided Farm.
2. Open Records and confirm neighbour ids (kind `neighbour`) and inventory lots (kind `lot`) are listed.
3. Open More Tools and read `get_community` and `get_drift_risk`; confirm the output lands in the Journal inbox.
4. On a windy day, open Spray and confirm no drift-risk warning is shown at confirmation (regression case), then check `get_drift_risk` separately.
5. Spray and confirm a complaint appears in Alerts as plain text.
6. Respond to the complaint from More Tools; confirm the neighbour picker and whether a notice id is required.
7. Donate an unsellable lot from More Tools; confirm the lot picker and recipient field.
8. Share a machine with a neighbour and return it; confirm both entity pickers.
9. In Manual, confirm a required entity key with no records still cannot be staged (regression case).

## Core dependencies (out of scope)
- NSC-01 (High): `deliver_to_coop` calls `neighbourSaleBlock(state, lot.productId)` without the persisted lot, so held or residue-failed lots can bypass the shared safety gate. This is core work, not a frontend fix.
- Standing/donation effects and their NAV neutralization are engine behaviour; the UI only needs to surface them.
- All required community tools exist in `TOOL_REGISTRY`; none is missing.

## Post-pass update
- **What changed:** The first pass said neighbour ids could never become pickers and that optional entity ids disappeared. The frontend now derives entity options from a full-state records walk, renders unknown entity keys as text, indexes every available tool in More Tools, wires the Shop, and accepts seed entry; the plan queue also accepts specialist calls, so the old "plan cannot batch the community loop" gap no longer holds (`plan.ts:30-51`). The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it, frontend-fixable:** no Community card; counterparty and complaint-notice records are skipped by the directory; no drift badge in the spray dialog; alerts and alert suggestions are not actionable; no donation/loan/sale-block feedback; the stage gate still blocks required entity keys with no options.
- **What still blocks it, core dependencies:** NSC-01 sale-gate bypass. Standing and donation economics are engine behaviour the UI must surface.
