# The seed-production farmer (seed SKUs as the product)

## Verdict
Playable with manual fallback: seed-SKU planting, purity gates, relicensing, and specialty settlement are all Manual tool forms, while Guided Farm has no seed-production or certification surface and the Shop's seed tab cannot be opened.

## Player loop
Choose a seed SKU and plant it as a seed crop rather than a commercial grain crop, respect isolation and refuge requirements, avoid replanting saved trait seed, harvest and keep purity, relicense legitimate purchased seed at a state-derived quote, sell the seed output through the specialty path, and repeat across a second seed year while holding invariants.

## Required actions
- Orient: `get_input_market`, `get_field_status`, `get_crop_guide`, `get_observation`.
- Buy and license: `order_input`, `relicense_seed`.
- Plant and tend: `plant_field`, `scout_field`, `spray_field`, `irrigate_field`.
- Harvest and hold: `harvest_field`, `store_grain`/`manage_storage`, `get_inventory`.
- Sell as seed: `sign_specialty_contract`, `file_specialty_document`, `settle_specialty_contract`, `get_lot_provenance`.
- Verify: `get_certifications`, `get_contract_terms`, `get_contract_settlement`.
- Advance: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Discover seed SKUs | Partial — `order_input` lists catalog products by name | Yes — `get_input_market` read | Job only | No approved-SKU badge, purity data, or price; Shop seeds tab is unreachable (`GameScreen.tsx:112`) |
| Buy seed | Yes — "Order supplies" | Yes | Job only | No SKU detail or saved-seed warning before purchase |
| Re-license seed | None | Yes — `relicense_seed` in the inputs domain | Job only | Product id is free text; quote is only returned after submit |
| Plant seed crop | Yes — "Plant a crop" | Yes | Job only | No isolation-distance or refuge preflight; no indication that this is a seed crop |
| Saved-seed guard | None | Rejection only after submit | Job only | No saved-seed status card; `plantingBlocked` is a result code |
| Purity gates | None | Read-only results in Inbox | Job only | No isolation map, refuge progress, or breach warning |
| Seed lot identity | None | Raw tool results | Job only | Inventory is aggregated and drops lot ids (`observation.ts:103-138`) |
| Specialty sale | Partial — Guided sell is `sell_product` only | Yes — contract/document/settle tools | Job only | No contract board or seed-lot selector |
| Certification | None | `get_certifications` read | Job only | No certification status card |

## Critical gaps
1. **No seed-production desk.** Approved SKU, purity gates, isolation distance, refuge percentage, saved-seed flags, fine exposure, and relicense quotes are never assembled in one screen; all are Manual reads or post-submit rejections.
2. **Seed state may be redacted away.** `buildTurnContext` removes every observation key containing "seed" (`observation.ts:21-35`). The intent is to hide the RNG seed, but the key-name match also hides seed-SKU and seed-inventory fields before they reach any screen.
3. **The Shop's seed tab cannot be opened.** There is no `setShopOpen(true)` anywhere, and the dialog has no price/stock columns even if opened.
4. **`relicense_seed` is expert-only.** It is a Manual form with a free-text product id and a state-derived quote returned only after submit.
5. **No preflight for purity rules.** A player learns about an isolation or refuge breach only after planting or at settlement.
6. **Seed lots are not identifiable.** Provenance and specialty settlement need lot ids that are not exposed in the UI.

## Recommended UX
- Add a **Seed desk** card: one row per SKU with approved status, variety, unit, price, isolation requirement, refuge requirement, saved-seed blocked flag, fine exposure, relicense quote, and actions Buy / Re-license.
- Overlay **isolation distances** on the farm map when a seed crop is selected, and warn in the Plant dialog before submit if another crop is too close.
- Show **refuge progress** and a purity-gate checklist on the selected field card.
- Add a **saved-seed status** row with an explicit "replant blocked" explanation and a relicense shortcut.
- Narrow seed redaction to the actual RNG seed value (or an allowlist of secret keys) instead of every key containing "seed".
- Fix the Shop trigger and make the seeds tab a real SKU table.
- Add a specialty **contract board** for the seed output with document checklist and settlement status.

## Priority
- **P1:** Seed desk + redaction fix; seed identity is currently both hidden and hard to act on.
- **P1:** isolation/refuge preflight at planting.
- **P2:** contract board and certification status.

## Acceptance script
1. Start a 365-day farm. Confirm Guided Farm has no seed-production, purity, relicense, or certification chore.
2. Try to open the Shop. Confirm no trigger exists.
3. Order a seed product through "Order supplies". Confirm the product list shows no approved-SKU, purity, or price detail.
4. Plant the seed crop. Confirm no isolation or refuge warning appears.
5. In Manual mode, attempt to replant saved trait seed. Confirm the block appears only as a result code and a fine (if any) is only in the envelope.
6. Run `get_input_market` and inspect the Inbox entry. Confirm whether seed-state fields are present or redacted.
7. Run `relicense_seed` with a typed product id. Confirm the quote is state-derived and caller prices are ignored, but only visible after submit.
8. Sign a specialty contract, file its document, and settle it. Confirm no contract board exists.
9. Repeat a second seed year and confirm the same manual steps are required.

## Core dependencies (out of scope)
- **SP-01:** activation trusts caller saved-seed flags and `postStewardshipFine` has no per-lot idempotency, so one lot can be fined twice.
- **SP-03:** `seedSkuGateMet` fails open when no programme id is supplied.
- These need `src/farmbench` fixes; the frontend can only display the resulting state accurately.
