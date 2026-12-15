# Identity-preserved / malting-barley contract grower - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/25-identity-preserved-contract-grain-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the seed board is a real identity chain (SKU, purity, isolation, refuge, off-type, cleanout hours, licence, saved-seed hold) and the sprayer care card is thorough, but a specialty contract can only be settled, never signed, filed or read in the dashboard, and no screen shows the protein band the malting premium depends on.

## What the prompt asks for

- A Programme card with terms, approved seed SKUs, premium, delivery dates and the required document checklist, shown before signing.
- Signing one specialty contract and filing only documents the programme actually publishes.
- Refuge-compliant seed with a real seed-lot identity, and relicensing when the saved-trait licence expires.
- Planting against the contract and seed lot, staging nitrogen for protein, following malting guidance and keeping the sprayer clean.
- Recording isolation, sampling the lot, and filing the cleanout, off-type and malting evidence.
- One readable settlement ticket for the IP premium, the failed-lot discount or the feed fallback, with no outlet bypassing the gates.
- A margin lesson: premium against seed, nitrogen, isolation, cleanout, compliance, storage and delivery.
- A Contract screen with Programme, Seed, Production, Identity and Settlement tabs, a malting-nitrogen card, a sprayer hygiene card and a delivery calendar.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Programme card with terms, seed, premium, delivery, documents before signing | partial | partial | no | Seed ticket shows programme, premium, delivery window, shortfall and settled lots after signing `seed-production-card.tsx:188-229`; contract book covers only forward/basis/HTA/min-price `protocol.ts:1226-1243` |
| Sign a specialty contract | no | yes | no | `sign_specialty_contract` exists server-side `tools/registry/markets-specialty.ts:372`; no frontend catalog entry |
| File a specialty document from the published list | no | yes | no | `file_specialty_document` server-side `tools/registry/markets-specialty.ts:560`; no frontend action |
| Read specialty terms | no | yes | no | `get_specialty_terms` server-side `tools/registry/markets-specialty.ts:765`; no frontend action |
| Refuge-compliant seed with a real lot identity | yes | yes | partial | Seed board `seed-production-card.tsx:66-186`; refuge fields at planting `action-fields.ts:504-516`; seed-lot picker `entity-options.ts:321-329` |
| Re-license expired saved-trait seed | yes | yes | no | Re-license button `seed-production-card.tsx:145-160`; suggestion `suggestions.ts:353-360`; glossary `glossary.ts:703-721` |
| Plant against the contract and seed lot | partial | yes | partial | `seedLotId` is an optional plant field `action-fields.ts:314-317,525`; no contract selector ties the planting to a programme |
| Stage nitrogen for protein / malting guidance | partial | partial | no | Nutrient advisory `crop-desk.tsx:882-947`; pH block `973-1000`; the desk says protein is on the barley field read, not this view `crop-desk.tsx:1360-1367` |
| Sprayer cleanout evidence | yes | yes | no | Sprayer care card `sprayer-hygiene-card.tsx:102-170`; cleanout hours on the seed board `seed-production-card.tsx:120-126` |
| Record isolation | yes | yes | no | `record_isolation` action via `seed-production-card.tsx:163-173`; suggestion `suggestions.ts:362-372` |
| Sample the lot | yes | yes | partial | `sample-lot` `action-catalog.ts:911-916`; optional contract/programme ids `action-fields.ts:770-777` |
| Off-type and malting evidence rows | partial | partial | no | Off-type appears as a seed-board gate `seed-production-card.tsx:70,128-133`; no malting evidence row exists |
| Settle with premium, failed-lot discount or feed fallback on one ticket | partial | yes | no | `settle-specialty` `action-catalog.ts:775-781`; specialty path label `settlement-preview.ts:405`; seed ticket premium stays an estimate `seed-production-card.tsx:216-226` |
| Learn the margin (premium vs costs) | no | no | no | No margin view; the season recap has no specialty block `season-recap.ts:167-217` |
| Contract screen with five tabs | no | no | no | No such screen; specialty data lives in the Seed board only |
| Delivery calendar | partial | partial | no | Programme timeline `program-plan.ts` and deadlines `programs-desk.tsx:163-215`; the prompt notes specialty deliveries may not be in the shared feed |
| Warnings (delivery, document, refuge, protein, sprayer, licence) | partial | partial | no | Saved-seed and isolation suggestions `suggestions.ts:353-372`; no delivery, document or protein warning |
| AI contract view with gates and codes | no | no | no | Raw log `AIScreen.tsx:790-806`; domain grouping only `decision-trace-panel.tsx:107-155` |
| Teaching of identity preserved, malting, cleanout | partial | partial | n/a | `glossary.ts:675-721` covers seed identity, refuge, off-type and trait licence; no malting or cleanout entries |
| Keyboard, units, non-colour, reduced motion | partial | partial | n/a | Native buttons and focus trap `action-dialog.tsx:137`; gates carry badges and words; reduced motion `global.css:216` |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The specialty contract lifecycle is engine-only in the dashboard. `sign_specialty_contract`, `file_specialty_document` and `get_specialty_terms` (`tools/registry/markets-specialty.ts:372,560,765`) have no frontend action, and `ContractTermsView` explicitly carries only forward/basis/HTA/min-price rows (`protocol.ts:1226-1243`). The catalog offers only delivery (`action-catalog.ts:775-781`).
- There is no Programme card. The only place a programme id, premium, delivery window and shortfall rate appear is the seed ticket after signing (`seed-production-card.tsx:188-229`), so the player cannot evaluate terms before committing.
- The document checklist is generic. `program-plan.ts:191` pushes "Signed application, Acreage map, Practice records" for a program record; no specialty programme's published document list is shown, and `file_specialty_document` is unreachable.
- Protein has no working surface. The crop desk says protein is on the barley field read, not this view (`crop-desk.tsx:1360-1367`); only the lot passport shows protein at sale (`lot-quality.ts:123-124`) and the settlement preview explains the general premium/discount (`settlement-preview.ts:383-384`). A malting band with staged nitrogen guidance is absent.
- The seed identity gates are the best part of the feature (`seed-production-card.tsx:66-186`), but they are framed around seed programmes; a malting barley contract's own isolation, off-type and malting rows have no shared gate table with evidence sources.
- Cleanout evidence lives in the Sprayer care card (`sprayer-hygiene-card.tsx:102-170`) and on the seed board (`seed-production-card.tsx:120-126`), but no contract screen says "this programme requires a clean sprayer before the next pass".
- `sample_lot` accepts a contract or programme id (`action-fields.ts:770-777`) but nothing links a sampled lot back to its contract in the UI.
- No delivery calendar carries specialty slots; if the shared deadline feed omits them, they are invisible.
- The settlement ticket cannot be read: `settlement-preview.ts:405` labels a specialty path, and the seed ticket says the net is priced at delivery and stays an estimate (`seed-production-card.tsx:216-226`), but premium, failed-lot discount and feed fallback are never shown as separate lines.
- No margin view exists: premium against seed, nitrogen, isolation, cleanout, compliance, storage and delivery is not reconciled anywhere.
- No empty state describes the programme before a contract is signed.

## Proposed UX

- **Grain desk -> Specialty contracts entry:** a card listing programmes with name, premium band, delivery window count, document checklist progress and one "View programme" verb.
- **Contract screen header:** programme name, contract id, status, premium estimate, next delivery date and a gate summary (documents 2 of 4, refuge met, sprayer clean).
- **Programme tab:** terms, approved seed SKUs, premium, delivery schedule and the document checklist with each item's status, due day and "published for this programme" source. Sign is the only commit, after a preview.
- **Seed tab:** the existing seed board scoped to the contract's lot: SKU, seed lot id, refuge acres entered against required, licence state and the re-license verb.
- **Production tab:** the nitrogen stages applied, current protein estimate against the malting band as a gauge with the band shaded, the next-stage guidance, and sprayer hygiene status with a link to cleanout.
- **Identity tab:** one gate table - isolation, sample, cleanout, off-type, malting - each with pass/fail/pending, the measured versus required value, and the evidence source ("from record" or "not published"). A typed attestation is never accepted as a pass.
- **Settlement tab:** the delivery calendar (slot, day, state), then the ticket with delivered quantity, IP premium, failed-lot discount, feed fallback, fees and net, each line marked settled or estimate. A "what if it fails" preview shows the feed fallback before the player chooses.
- **Malting-nitrogen card:** a small band gauge with the current protein, the band, and one sentence on how the next nitrogen stage moves it.
- **Primary flow:** Grain desk -> Specialty contracts -> View programme -> Sign -> Seed -> Plant against lot -> Production -> Identity gates -> Delivery calendar -> Settle -> ticket.
- **Empty state:** "No specialty contract signed. The programme lists its seed, premium and delivery terms before you commit."

## Data and server needs

- Frontend catalog entries for `sign_specialty_contract`, `file_specialty_document` and `get_specialty_terms` (`tools/registry/markets-specialty.ts:372,560,765`).
- Add specialty rows to the contract slice or a parallel `SpecialtyTermsView` so the contract book and the new screen share one shape; `ContractTermsView` currently excludes them (`protocol.ts:1233-1243`).
- Publish per-contract gate rows with evidence source and measured/required values, reusing the `SeedLotView` pattern (`protocol.ts:3792-3830`).
- Publish specialty delivery dates as deadline rows with `enablingTool`, even when the shared feed omits them.
- Publish the protein band and the current protein estimate from the engine; `input-plan.ts:562` already notes projected grain protein in the fertilize preview, so this is a projection gap, not new math.
- Link the sprayer cleanout requirement to the programme on the sprayer hygiene slice (`protocol.ts:3753`).
- Keep `redactSeeds`; premium, protein and delivery fields must survive redaction.

## Accessibility

- Keyboard path: Grain desk -> Specialty contracts -> contract -> tablist -> dialog -> confirm; focus is trapped and restored (`action-dialog.tsx:137`, `hooks/use-focus-trap.ts:38-41`).
- Pass, fail, pending and due each carry an icon and a word, never colour alone.
- Units always with tabular figures: % protein, bu, $/bu, acres, days.
- The document checklist reads as a list and as a table; every gate states its evidence source.
- Reduced motion (`global.css:216`) removes seal and ticket animations; final values remain.
- 8th-grade copy; add malting and cleanout to the glossary beside identity, refuge, off-type and trait licence (`glossary.ts:675-721`).

## Player mental model and learnability

- **Prerequisites:** a contract is a promise with a spec; identity means keeping the lot separate; nitrogen affects protein; cleanout is evidence, not an opinion.
- **Likely misconception:** "The premium is automatic once the contract is signed." The Programme card must show every gate and its evidence so the premium feels earned, not assumed.
- **First success:** signing the contract and seeing the delivery schedule appear.
- **Teaching order:** programme, seed and refuge, production and protein, identity documents, settlement.
- **Safe practice:** practice mode; the terms are readable before signing; the settlement is previewed before it posts; a failed lot shows the fallback before the choice.

## Usability risks

- **A missing document is discovered at delivery** - prevention: the checklist with due days lives on the Programme card, not only in the inbox; recovery: file it before the slot.
- **Protein drifts out of the malting band** - prevention: staged nitrogen with the band and guidance visible; recovery: the lot may go feed, and the ticket explains it.
- **A typed attestation is trusted instead of a record** - prevention: gates display "from record" evidence and never a typed pass; recovery: record isolation or sample the lot.
- **Trust risk: a specialty delivery deadline is absent from the deadline feed** - prevention: the Programme card always carries its own delivery dates; recovery: the calendar and contract detail.
- **A gate's fix button is disabled with an invisible reason** - prevention: a gate that cannot be fixed today (no sprayer free, licence pending) says why on the row; recovery: the row links to the sprayer list or the licence action.
- **A provisional premium is read as the settlement** - prevention: any premium before settlement is marked "(estimate)" and the settled figure appears only on the ticket; recovery: the settlement receipt.

## Emotional experience and pacing

- **Before:** ambition - the premium is real money for care.
- **During:** meticulous attention to a chain of small evidence.
- **After:** pride when the premium settles; resolve when a lot fails.
- **Peak and ending:** the settlement ticket is the peak; the season margin is the ending. Remove ambiguity about why a lot failed.

## Juice and feedback moments

- **Contract signed** (level 2): the contract seals and the delivery calendar appears; reduced motion: static seal; sound: one paper sound, opt-in.
- **Identity gate passes** (level 1): the checklist row ticks with its evidence link; reduced motion: static tick; sound: none.
- **Settlement** (level 3): the ticket lines settle in order and the net counts to its value; reduced motion: final numbers; sound: a coin settle, opt-in.
- **Failed lot** (level 2): a calm amber card naming the failing gate; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the premium be shown as a range before delivery, or only at settlement?
- Which document checklist items should be mandatory versus advisory?
- Is protein best taught with a gauge, or with a stage-by-stage nitrogen plan?
- Should the malting contract live in the Grain desk or in the Seed board where the identity gates already are?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The programme card lists required documents, seed SKUs and delivery dates before signing.
- [ ] A specialty delivery date is visible on the contract card even if the inbox deadline feed does not include it.
- [ ] The refuge requirement blocks a short seed order with the exact acres needed.
- [ ] The seed lot identity, not a typed attestation, is used at planting.
- [ ] Sprayer cleanout evidence is required when hygiene applies.
- [ ] Identity gates show their evidence source and never accept a typed pass.
- [ ] The settlement ticket separates premium, failed-lot discount and feed fallback.
- [ ] Every other outlet enforces the same identity gates.
- [ ] The season view reconciles premium against seed, nitrogen, isolation, cleanout, compliance, storage and delivery.
- [ ] No raw document id, seed lot id or tool name is shown as a label; ids live only in the checklist disclosure.
- [ ] Refuge acres, nitrogen rate and delivery quantity are bounded, unit-labelled and defaulted from the contract or lot.

## Core dependencies (out of scope)

- Identity gates, premium and failed-lot pricing are engine authority (`engine/specialty-contracts.ts:20-84`).
- Refuge checks, seed delivery and saved-trait licensing are engine rules.
- Protein from nitrogen and malting quality are engine models.
- Delivery window misses are engine events.
- Specialty delivery deadlines may not appear in the shared deadline feed; the contract card must carry them itself.
