# The identity-preserved / malting-barley contract grower

## Verdict
**Playable with manual fallback.** A specialty contract can be signed, and its contract id now appears in the Records directory with a picker, so document filing, sampling and settlement are addressable instead of hidden. Guided still has no contract desk: the specialty tools live only in the More Tools index, optional contract/seed-lot arguments are not rendered there, and tying a planting to a contract or seed lot requires Manual. No runtime behavior was re-probed; this pass is a frontend source review.

## Player loop
- Read specialty terms, approved seed SKUs, crop guide, input market and field state.
- Sign the programme contract, order refuge-compliant seed, isolate equipment and fields, and file each required document.
- Plant with the contract and seed lot, manage nitrogen for protein, spray with cleanout discipline, and keep label/refuge gates.
- Harvest to a clean lot, sample and persist identity evidence, and settle the contract for the IP or malting premium (or the failed-lot fallback).
- Reconcile premium versus seed, N, isolation, cleanout and delivery costs, and repeat a conforming and a failed cycle.

## Required actions
- Orientation: `get_specialty_terms`, `get_crop_guide`, `get_input_market`, `get_field_status`, `get_profit_levers`.
- Contracting: `sign_specialty_contract`, `file_specialty_document`.
- Seed: `order_input` (refuge fields), `relicense_seed`.
- Production: `plant_field` (`contractId`, `seedLotId`), `fertilise_field`, `get_malting_n_guidance`, `spray_field`, `manage_sprayer` (`register`/`clean`/`status`).
- Harvest and identity: `harvest_field`, `record_isolation`, `sample_lot`, `file_specialty_document`.
- Settlement: `settle_specialty_contract`, `sell_spot`, `settle_elevator`, `get_profit_levers`.
- Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Specialty terms / programme list | More tools read | Yes - read tool, output in Inbox | Generic run only | No contract desk |
| Sign specialty contract | More tools specialist; programme is text | Yes - programme text; generated contract id returned | Generic run only | No terms/premium preview |
| Refuge seed ordering | Order supplies chore; seeds tab in Shop | Partial - product picker, refuge acres numeric | Generic run only | No refuge calculator or license status |
| Plant to contract / seed lot | Plant a crop chore; contract/seed-lot fields not shown | Partial - `contractId` picker; `seedLotId` free text | Generic run only | Planting not tied to contract or seed identity in Guided |
| Malting N guidance | More tools read | Yes - read tool | Generic run only | No protein target gauge |
| Sprayer cleanout | More tools specialist | Partial - machine picker; action text | Generic run only | No cleanout evidence checklist |
| Record isolation | More tools specialist | Yes - field/lot picker plus distance | Generic run only | No map or required-distance check |
| Sample lot | More tools specialist | Yes - lot picker, optional contract picker | Generic run only | No identity-gate summary |
| File specialty document | More tools specialist | Yes - contract picker plus document text | Generic run only | No document checklist or filed status |
| Settle contract | More tools specialist | Yes - lot and contract pickers | Generic run only | No premium vs failed-lot preview |

## Critical gaps
- **No identity-preserved surface.** Every specialty tool is reachable only through the specialist fallback in More Tools (`src/_astro/src/game/action-catalog.ts:624-640`); programme terms, required documents, filed status, identity gates and settlement terms exist only as Inbox prose.
- **Contract ids are now addressable, but not everywhere.** Signed specialty contracts live under `extendedSystems.signedSpecialtyContracts` (`src/farmbench/tools/registry/markets-specialty.ts:129-150`), so the Records walker publishes them as `contract` records (`src/_elysia/app/src/sessions/records.ts:135-184`) and `contractId` becomes a picker (`src/_astro/src/game/entity-options.ts:69-94`). Inventory lots similarly become `lotId` pickers. `seedLotId` has no matching record kind (seed lots are inventory lots), so it stays free text.
- **Guided cannot tie planting to the contract.** `plant_field`'s `contractId`/`seedLotId` are optional arguments, and the Guided dialog only renders required keys plus curated extras (`action-catalog.ts:544-561`; `src/_astro/src/components/game/action-dialog.tsx:104-117`), so the contract/seed-lot selectors appear only in Manual.
- **No identity evidence view.** Sample results, isolation distance versus requirement, cleanout/off-type/refuge/audit gates and the premium-versus-fallback arithmetic have no structured display; `get_specialty_terms` and `sample_lot` output is Inbox text.
- **The context still has no contract model.** `TurnContext` exposes `records` but no contracts or specialty lots (`src/_elysia/app/src/protocol.ts:647-671`), and Holdings only aggregates inventory by product.
- **The AI cockpit cannot be briefed.** It is a generic job launcher with model/seed/days fields and no persona, stance or strategy input (`src/_astro/src/islands/AIScreen.tsx`).

## Recommended UX
- Add an **Identity-preserved contract** desk: programme terms, premium and delivery schedule, required-document checklist with file status, refuge acres, seed license status and a cleanout evidence list.
- Make contract, lot and seed-lot rows first-class pickers everywhere they are accepted; extend the entity mapping so `seedLotId` resolves to the inventory-lot options.
- Show a contract/seed-lot selector inside the Guided planting chore whenever a specialty contract is active.
- Show isolation distance versus required distance on a field card, with a warning when the neighbouring crop breaks the gate.
- Add a protein/N guidance gauge for malting barley, and a settlement preview comparing IP premium, malting price and failed-lot fallback.
- Render samples and settlement tickets as structured cards with a raw disclosure, and add a strategy brief to AI cockpit jobs.

## Priority
P1 - contracting and agronomy work, and identity ids are now selectable; but identity evidence and the premium still have no dedicated surface, so the persona is driven from Manual.

## Acceptance script
1. Start a Manual session; call `get_specialty_terms` and confirm the programme list appears in the Inbox.
2. Sign a programme with `sign_specialty_contract programme=<id>`; confirm the returned contract id appears in Records and as a `contractId` picker.
3. Plant the contracted crop: confirm Guided has no contract/seed-lot field while Manual offers the contract picker and a free-text seed lot.
4. File a specialty document with the contract picker and a published document id.
5. Harvest, then run `sample_lot` with a lot picker and `settle_specialty_contract` with lot and contract pickers.
6. Confirm the premium posts, then compare with `sell_spot` for the same lot.
7. Open More Tools and confirm the specialty actions are generic specialist entries with no dedicated terms or document panel.

## Core dependencies (out of scope)
- Every named tool is registered (`sign_specialty_contract`, `file_specialty_document`, `record_isolation`, `sample_lot`, `settle_specialty_contract`, `get_specialty_terms`, `relicense_seed`, `manage_sprayer`, `get_malting_n_guidance`, ...); no core tool is missing.
- Known core issue carried from the prompt, not re-audited here: F25-01 (Medium) - `specialtyContractDeadlines` has no caller; `namedDeadlines` scans only `state.market.contracts`, so signed specialty deliveries never appear.

## Post-pass update
- **What changed since the first pass:** The Records directory now walks farm state, including `extendedSystems.signedSpecialtyContracts`, and publishes contract/lot ids (`src/_elysia/app/src/sessions/records.ts:135-184`); entity mapping turns matching keys into pickers with a free-text fallback (`src/_astro/src/game/entity-options.ts:69-94`; `src/_astro/src/components/forms/schema-form.tsx:676-754`). More Tools lists every available specialty tool, Shop/Records are reachable, and New Farm accepts seed/horizon (`src/_astro/src/islands/GameScreen.tsx:606-629, 542-569`). The verdict moved from **Not playable** to **Playable with manual fallback**.
- **What still blocks it:**
  - Frontend-fixable: no contract desk or identity-gate summary; Guided planting lacks contract/seed-lot inputs; `seedLotId` has no picker; document/premium previews are Inbox prose; AI has no persona brief.
  - Core dependencies: F25-01 (specialty delivery deadlines are never surfaced). No core tool is missing.
