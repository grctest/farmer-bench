# The nitrogen-MRTN steward farmer

## Verdict
**Needs core work.** The frontend now lists the MRTN, soybean-guidance and nutrient-status reads in More Tools, renders every optional field a tool's schema declares in Manual (including `previousCropId` for the MRTN read) and reaches the Shop, but core V29-04 still makes the MRTN guidance unreachable at the dispatcher boundary, and no screen shows a nitrogen balance. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
- Read soil N/P/K, nitrate versus total N, pH, lime status, mineralization and credit-relevant history.
- Choose a corn MRTN band (after soybean, corn or alfalfa) with legume, manure and nitrate credits; read soybean guidance.
- Soil-test, order fertilizer, apply staged N within fall-anhydrous and wet-spring timing rules, and lime if needed.
- Follow uptake-shaped demand through the season, harvest and export, and keep the nutrient mass balance from overdrawing.
- Repeat a second application/harvest cycle and compare cost, loss and quality.

## Required actions
- Orientation: `get_field_status`, `get_soil_status`, `get_soil_report`, `get_nutrient_status`, `get_nitrogen_balance`.
- Guidance: `get_corn_mrtn_n_rate_band`, `get_soybean_nitrogen_guidance`.
- Application: `soil_test`, `order_input`, `fertilise_field`, `apply_lime`, `apply_manure`.
- Export: `harvest_field`, `settle_crop_nutrients` (through harvest), `sell_spot`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Soil / nutrient status | More tools (read) | Yes - read tools, output in Inbox | Generic run only | No nutrient dashboard |
| Nitrogen balance | More tools (read) | Yes - read tool | Generic run only | Inbox prose, no mass-balance view |
| Corn MRTN band | Listed in More tools, but the dialog has no fields (no required group) | Yes - field and previous-crop fields render; `previousCropId` is free text, no crop picker | Generic run only | Guidance unreachable per V29-04; no band card |
| Soybean N guidance | More tools (read) | Yes - read tool | Generic run only | No credit breakdown shown |
| Soil test | Yes (`Soil test a field`) | Yes - sampling mode | Generic run only | No pending-result queue |
| Order fertilizer | Shop is reachable and prefills the product; the order dialog itself shows no product or quantity field | Partial - the generated `order_input` schema is narrowed to described arguments, so no product picker is exposed | Generic run only | No quantity/price preview in the dialog |
| Fertilise a field | Yes | Yes | Generic run only | No timing-rule warnings |
| Apply lime | Yes - tons/acre from required group | Yes | Generic run only | No pH target advice |
| Manure application | Listed in More tools; dialog fields depend on the generated schema | Partial - raw manure fields | Generic run only | No credit overlap warning |
| Harvest / export | Yes | Yes | Generic run only | No nutrient export summary |
| Records / ids | Records dialog lists published ids | Records dialog | n/a | Previous-crop catalog ids may not be records |
| Advance | Yes | Yes | Runs automatically | None |

## Critical gaps
1. **Known core blocker V29-04.** MRTN guidance is unreachable at the dispatcher boundary and the read tools cannot surface the builder's final credited rate (`src/farmbench/tools/registry/observe.ts:686`). No UI can make the persona's central decision.
2. **Guided cannot pass a previous crop.** `get_corn_mrtn_n_rate_band` has no required argument group, so the specialist dialog renders no inputs (`src/_astro/src/game/action-catalog.ts:544-561`). Manual shows both `previousCropId` and `previous_crop`, but `previousCropId` falls back to free text because `entity-options.ts:41-99` only offers ids for context entities and farm records.
3. **No nutrient panel.** Nothing renders soil pools, nitrate, pH, lime, mineralization, denitrification, credits or mass balance; the reads land in the journal/Inbox text (`journal-panel.tsx:198-241`).
4. **Timing rules are not surfaced before an application.** Fall-anhydrous soil temperature, wet-spring retention, nitrate-credit decay, split-N efficacy and top-dress cutoff are not shown as warnings in the action dialog (`action-dialog.tsx:73-112`).
5. **Soil-test results are delayed but have no queue.** There is no pending-test card or result badge; the output lands in Inbox text.
6. **Units are raw.** lb/ac versus kg/ha, product versus nutrient basis, and no cost-per-lb-N preview.
7. **Shop prefill is the only Guided order path.** `ShopDialog` can now open `order_input` with the product prefilled (`shop-dialog.tsx:170-181`, `GameScreen.tsx:826-835`), but `order_input` has no required group, so the order dialog itself renders no visible product or quantity control (`action-catalog.ts:544-561`).

## Recommended UX
- Add a **Nutrients** desk per field: N/P/K/pH/lime gauges, nitrate versus total N, organic matter, credit ledger (legume, manure, nitrate test), and a mass-balance bar.
- Add an MRTN card: previous-crop picker, band low/expected/high, every credit subtracted, final credited rate, and a one-click "apply this rate" that prefills the fertilizer form.
- Add a timing calendar showing fall-anhydrous block, wet-spring retention window, split-N stages and top-dress cutoff, with a warning on the application form.
- Add a soil-test lab queue with pending/available results and a link to the report.
- Show nutrient export and remaining pools after harvest; keep units toggleable (lb/ac vs kg/ha).
- Render `get_nutrient_status` and `get_nitrogen_balance` as structured panels, not Inbox prose.
- Let specialist dialogs expand optional fields so the MRTN and order forms are usable in Guided.

## Priority
P1 - even with perfect UI the key guidance is currently unreachable in core; the UI work should land together with the V29-04 fix.

## Acceptance script
1. Start a Manual session with a fixed seed (the seed input now exists).
2. Read `get_soil_status`, `get_nutrient_status` and `get_nitrogen_balance` from More tools and confirm the output appears as Inbox text.
3. In Manual, open `get_corn_mrtn_n_rate_band`; confirm `previousCropId` and `previous_crop` both render and `previousCropId` has no crop picker.
4. Submit a previous crop and record the current V29-04 outcome (no runtime claim is made here).
5. Open More tools and search `get_corn_mrtn_n_rate_band`; confirm the dialog has no fields.
6. Soil-test a field, confirm the delayed result, then read the report.
7. Open Shop, order fertilizer, and confirm the product is prefilled while the order dialog shows no product control.
8. Apply lime and confirm pH changes.
9. Harvest and confirm export is capped by available pools and the mass balance reconciles.
10. Confirm no nutrient or MRTN card exists anywhere in Guided.

## Core dependencies (out of scope)
- Every named tool is registered (`get_corn_mrtn_n_rate_band`, `get_soybean_nitrogen_guidance`, `get_nutrient_status`, `get_nitrogen_balance`, `soil_test`, `fertilise_field`, `apply_lime`, `apply_manure`, ...); no core tool is missing.
- Core blocker carried from the scenario brief, not re-audited here: V29-04 (High) - MRTN guidance is unreachable at the dispatcher boundary and the read tools cannot surface the builder's final credited rate. The brief also says all four MRTN findings remain open and that `nitrateCreditDecay` and the credit-band constants must not be treated as wired.

## Post-pass update
- **What changed since the first pass:** Shop, Records and the More Tools index are reachable in Guided (`GameScreen.tsx:606-629`, `:810-835`), and the index lists every available tool via the specialist fallback (`action-catalog.ts:624-640`). Manual no longer hides optional or entity fields: `schema-form.tsx:889-927` shows all properties, `:676-730` renders pickers when records exist, and `:732-754` renders hinted text inputs otherwise. Seed/blind-seed/horizon inputs were added to both session forms (`GameScreen.tsx:552-570`, `PlayScreen.tsx:287-289`). The verdict is unchanged at **Needs core work**.
- **What still blocks it:**
  - Frontend-fixable: no nutrient/MRTN card; Guided specialist dialogs show required-only fields; no timing warnings, lab queue, unit toggle or export summary.
  - Core dependencies: V29-04 MRTN guidance unreachable at the dispatcher boundary and the final credited rate not surfaced.
