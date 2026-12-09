# The variety-selection farmer

## Verdict
Playable with manual fallback. Variety ranking, seed ordering and variety-tagged planting exist as Manual tools, but Guided Farm never shows the ranking and its plant dialog exposes no variety, seed-lot or refuge inputs.

## Player loop
- Read each field's soil class, compaction, stone load, lime status, water and history; read the variety ranking separately for maturity/frost tradeoffs and market offers for destination prices.
- Rank varieties per field against stress and destination, then order seed with the right variety and refuge compliance.
- Plant matched genetics on the right acres, recording variety and seed lot; honour contract, seed-SKU and cleanout gates.
- Record isolation/specialty documents and relicense saved seed where the schema applies; reconcile seed premium, establishment, class/stone/compaction effects, yield, grade and settlement.

## Required actions
Field and soil reads: `get_field_status`, `get_soil_report`, `get_soil_status`.
Ranking and market: `get_variety_ranking`, `get_market_offers`.
Ordering: `order_input` (seed product, quantity, `variety`, refuge arguments).
Planting: `plant_field` (`field_id`, `crop`, `seed_units`, `variety`, `seedLotId`, machine/operator).
Stewardship: `file_specialty_document`, `record_isolation`, `relicense_seed`.
Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Field status (`get_field_status`) | Button "Check a field" | Yes | Partial: model only, no brief | No side-by-side stress comparison across fields |
| Variety ranking (`get_variety_ranking`) | No | Yes: crop picker, `remainingGdd`, `frostRisk` | Partial | Ranking output is Inbox text with no per-field join |
| Market offers (`get_market_offers`) | No | Yes: Inbox text | Partial | No destination comparison beside varieties |
| Order seed (`order_input`) | Button "Order supplies": empty form unless Shop prefill | Yes: product picker, quantity, variety, refuge fields | Partial | Shop is unreachable; Guided has no variety/refuge inputs |
| Plant (`plant_field`) | Button "Plant a crop": field target, crop, seed units, machine, operator | Yes: full union schema with filter | Partial | No variety, seed lot, population or refuge fields in Guided |
| Specialty document (`file_specialty_document`) | No | Yes: declared schema (`contractId`, `document`) | Partial | No contract picker |
| Record isolation (`record_isolation`) | No | Yes: declared schema (field/lot, distance) | Partial | No Guided action |
| Relicense seed (`relicense_seed`) | No | Yes: union form | Partial | No saved-seed status view |
| Soil report (`get_soil_report`) | No | Yes | Partial | Not surfaced in Guided |

## Critical gaps
- **No variety comparison screen.** The persona's edge is ranking genetics against field stress and destination; the UI offers a raw ranking tool and a field read but never joins them.
- **Guided planting cannot choose a variety.** `deriveInputs` renders only required arguments plus machine/operator, so `variety`, `seedLotId`, `targetPopulationPerAcre` and refuge flags are hidden. In Manual, `seedLotId` is an optional entity field with no records, so it is hidden there too.
- **Seed ordering is effectively unavailable in Guided.** The Shop is unreachable and `order_input` has no required fields, so the dialog is empty.
- **No stewardship feedback.** Refuge compliance, seed-SKU gates, cleanout hours and seed-lot identity are not displayed before or after planting.
- **No contract/document surface.** Specialty contract ids are free text and documents have no picker or status.
- **AI cockpit cannot be briefed** with the variety-matching strategy.

## Recommended UX
- Add a **Variety matcher** screen: a table of varieties (maturity, cold risk, yield potential, seed availability, price) joined to the selected field's stress profile and a chosen market destination; sort and pin a shortlist.
- Pre-fill `order_input` from the shortlist (product, variety, refuge acres, total acres) and show the deposit/arrival day.
- Extend the Guided plant dialog with variety selection, seed lot, target population and refuge compliance status; validate before submit.
- Add a stewardship checklist (refuge met, cleanout hours, seed SKU, saved-trait licence) with red/green states.
- Add contract and seed-lot entity options and a saved-seed inventory card.
- Add a strategy-brief field to AI cockpit jobs.

## Priority
P0: variety comparison and variety-aware planting. P1: seed ordering and stewardship checklist. P2: contract documents and AI brief.

## Acceptance script
1. Start a Guided farm. Confirm no variety ranking is reachable and the plant dialog has no variety field.
2. Switch to Manual, run `get_variety_ranking` for a crop with remaining GDD and frost risk; confirm the Inbox lists ranked varieties.
3. Run `get_field_status` for a field and compare the soil factors manually.
4. Search `order_input`, order a seed product with a variety and refuge acres, and confirm the order/deposit/arrival day.
5. Search `plant_field`, choose the field, crop, seed units and variety, stage and submit; confirm the planted field records the variety and that the seed-lot field is absent (current blocker).
6. Confirm refuge or seed-SKU violations are rejected with a named code and that no UI shows the compliance state beforehand.
7. Confirm the AI cockpit has no strategy-brief input.

## Core dependencies (out of scope)
- Opening-scenario/ruleset selection and fixed-seed entry are not available in human modes.
- Variety ranking intentionally does not consume field or destination state (per the prompt); joining them is a frontend concern, not a core change.
