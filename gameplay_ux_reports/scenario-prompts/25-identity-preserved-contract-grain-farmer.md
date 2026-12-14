# Identity-preserved / malting-barley contract grower - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/25-identity-preserved-contract-grain-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Market and Settlement desks list contracts, buyers and tickets, delivering a specialty contract is a guided verb and lot quality already shows protein and provenance, but there is no Contract screen with Programme, Seed, Production, Identity and Settlement tabs, no refuge gate, protein band, sprayer hygiene card or delivery calendar.

## What the prompt asks for

- Read the programme: terms, approved seed, premium, delivery schedule and required documents before signing anything.
- Sign and file: one specialty contract, and only documents that are actually published for it.
- Start from identity: refuge-compliant seed with a real seed-lot identity, relicensed when the saved-trait licence expires.
- Produce to spec: plant against the contract and seed lot, stage nitrogen for protein, follow malting guidance, keep the sprayer clean.
- Preserve identity: record isolation, sample the lot, and file cleanout, off-type and malting evidence.
- Settle honestly: the IP premium, failed-lot discount or feed fallback on one readable ticket, with no outlet bypassing the gates.
- Learn the margin: premium against seed, nitrogen, isolation, cleanout, compliance, storage and delivery.
- Screens: Grain desk Specialty Contracts entry; Contract screen with Programme, Seed, Production, Identity and Settlement tabs; malting-nitrogen card; sprayer hygiene card; delivery calendar.
- Preview before commitment: premium terms, delivery obligation, seed cost, refuge requirement, nitrogen cost and cleanout cost.
- Never hide: that a gate reads the record rather than a typed attestation, the failed-lot discount, or whether a premium is an estimate.
- Failure states: refuge shortfall, expired licence, unclean sprayer, protein out of band, missed delivery, invalid document id, off-type failure, outlet bypass - each with a next action.
- Accessibility: full keyboard path, no color-only gate, units, checklist as list and table, reduced motion, explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grain desk with a Specialty Contracts entry | partial | partial | partial | `market-desk.tsx:737-779` Market records by kind; `settlement-desk.tsx:486-560` tickets and contracts; no Specialty entry or Contract screen |
| Programme card with terms, seed SKUs, premium, dates, documents | no | partial | partial | `get_specialty_terms` (`markets-specialty.ts:765-810`) returns terms; no component renders them or the document checklist |
| Sign a specialty contract | partial | yes | partial | `sign_specialty_contract` (`markets-specialty.ts:372`); `action-catalog.ts:550-557` guides only the marketing `sign-contract` |
| File a document from the published list | no | yes | partial | `file_specialty_document` (`markets-specialty.ts:560`); no document panel or published-id picker |
| Seed card: SKU, seed lot, refuge acres, licence status | partial | partial | partial | `order-input` action and `seedLots` (`input-plan.ts:406-540`); refuge args are in `inputs.ts:291-340`, licence in `relicense_seed` (`inputs.ts:516`); neither is surfaced |
| Plant consuming the real seed lot | partial | yes | partial | `plant` action (`action-catalog.ts:44-52`); seed-lot consumption and refusals are engine-side and appear only in the result |
| Nitrogen staging against the malting band | partial | yes | partial | `fertilize` action; `crop-desk.tsx:340-430` nutrient gauges; no protein band or stage guidance |
| Sprayer hygiene card and cleanout evidence | partial | yes | partial | `manage_sprayer` (`sprayer-hygiene.ts:48`); `sprayerHygieneAlerts` (`:931-975`) flows into the inbox; no status card in any desk |
| Record isolation and sample the lot | partial | yes | partial | `sample-lot` action (`action-catalog.ts:639-645`) -> `sample_lot` (`markets-specialty.ts:625`); `record_isolation` (`:698`) is specialist-only |
| Identity panel with pass/fail and evidence source | no | partial | partial | No identity gate component; gates exist in `specialty-contracts.ts:243-330` and the sample/lot records |
| Settlement ticket: premium, discount, fallback, fees, net | partial | yes | partial | `action-catalog.ts:534-541` `settle-specialty` -> `settle_specialty_contract` (`markets-specialty.ts:811`); `SettlementTicketBoard` (`market-depth.tsx:397-457`) itemizes a preview |
| Delivery calendar with slot states | partial | partial | partial | `settlement-desk.tsx:362-459` Delivery queue from `deliveryBookings` (`integrity-plan.ts:303-327`); no specialty calendar or missed-slot state |
| Season margin reconciliation | partial | partial | no | `season-recap.ts:139-163` is generic money plus score; no contract margin view |

Legend: yes = the requirement is directly supported; partial = the data or a fragment exists but the player-facing surface is incomplete; no = absent.

## Gaps

- `office-dialog.tsx` has no Specialty Contracts entry, and no Contract screen with Programme, Seed, Production, Identity and Settlement tabs exists.
- `action-catalog.ts` guides only the specialty settle (`settle-specialty`) and the marketing contract (`sign-contract`); `sign_specialty_contract`, `file_specialty_document`, `record_isolation` and `relicense_seed` are specialist tools.
- No component renders the programme card, the document checklist with status and due day, or the published document ids; the signed contract record's `documents` array is skipped by the generic record projection (`records.ts:149-165` keeps scalars only).
- No refuge gate card: seed SKU, seed lot id, refuge acres entered against required, and licence status are shown nowhere, even though `refugeOrderGate` (`inputs.ts:328-340`) enforces them.
- No protein band card with stages applied, the current estimate against the band and next-stage guidance; `crop-desk.tsx` nutrient gauges are not a protein model.
- No sprayer hygiene status card, even though the engine tracks it (`sprayer-hygiene.ts:107-140`) and its alerts reach the inbox.
- No identity panel with isolation map, sample result, cleanout, off-type and malting rows, each with pass/fail and evidence source.
- No grain lot passport for contract identity evidence; `market-depth.tsx:52-250` `SaleableLots` shows grade, protein, moisture and quotes, and `lot-quality.ts:37-245` adds provenance and traceability, but not contract gates.
- No delivery calendar that carries specialty slots even when the shared deadline feed does not; `context.deadlines` is the only deadline source and the contract card does not carry its own dates.
- No season margin view separating premium from seed, nitrogen, isolation, cleanout, compliance, storage and delivery.

## Proposed UX

- **Contract card (Market or Grain desk):** programme, premium, next delivery date, document checklist summary and a red gate count.
- **Contract screen:** tabs Programme, Seed, Production, Identity, Settlement, with a persistent header showing programme, premium, next delivery and gate status.
- **Programme:** terms, premium, delivery dates, and a document checklist where each row shows status (filed / due / invalid) and due day; Sign is a confirm that repeats the delivery obligation.
- **Seed:** SKU picker, delivered seed lot id, refuge acres entered against required with a live gate chip, licence status and a Relicense button when expired.
- **Production:** nitrogen stages applied, current protein estimate against the malting band with a gauge, next-stage guidance, and a sprayer hygiene chip with the cleanout action.
- **Identity:** isolation record, sample result, and cleanout / off-type / malting rows, each with pass/fail and a "from record" evidence source - never a typed pass.
- **Settlement:** lot and quantity picker, then a ticket preview with delivered quantity, IP premium, failed-lot discount, feed fallback, fees and net.
- **Delivery calendar:** every slot with day and state (upcoming, delivered, missed).
- **Primary flow:** Contract card -> Programme -> Sign -> Seed -> order refuge-compliant seed -> Production -> nitrogen stages -> Identity -> record isolation, sample -> Settlement -> preview -> settle.

## Data and server needs

- Add a typed `SpecialtyContractDeskView` under `DeskViews` (`protocol.ts:931-962`) with programme terms, documents (id, status, due day), seed (SKU, lot, refuge required/entered, licence), production (stages, protein estimate, band, sprayer status), identity gates (evidence source) and delivery slots.
- Project `specialty-contracts.ts`, `sprayer-hygiene.ts` and the seed/licence state rather than relying on generic records; signed contracts live on `extendedSystems.signedSpecialtyContracts` (`specialty-contracts.ts:40-58`).
- Extend `PreviewResult.details` (`protocol.ts:1240-1248`) for settlement with premium, failed-lot discount, feed fallback, fees and net; keep the same keys in the settled receipt.
- Add guided verbs in `action-catalog.ts` for `sign_specialty_contract`, `file_specialty_document` and the identity record/sample actions.
- Ensure the contract card carries its own delivery dates even when `context.deadlines` omits specialty deliveries.
- Keep `redactSeeds`; seed-lot identity must survive redaction while RNG seeds do not.

## Accessibility

- Keyboard path: Grain desk -> Contract -> tablist -> dialog -> confirm; `useFocusTrap` covers the office and action dialogs (`office-dialog.tsx:305`).
- No color-only gate: pass, fail, pending and due each carry an icon and a word.
- Units always: % protein, bu, $/bu, acres, days; tabular figures for money.
- The document checklist reads as a list and as a table; every gate states its evidence source.
- Reduced motion removes seal and ticket animations; final values remain.
- 8th-grade copy; "identity preserved", "refuge", "off-type" and "cleanout" explained on first use via `glossary.ts` (Protein already exists at `glossary.ts:100`).

## Player mental model and learnability

- **Prerequisites:** a contract is a promise with a spec; identity means keeping the lot separate; nitrogen affects protein; cleanout is evidence, not an opinion.
- **Likely misconception:** "The premium is automatic once the contract is signed." The programme card must show every gate and its evidence, so the premium feels earned rather than assumed.
- **First success:** signing the contract and seeing the delivery schedule appear.
- **Teaching order:** programme -> seed and refuge -> production and protein -> identity documents -> settlement.
- **Safe practice:** practice mode; the terms are readable before signing; the settlement is previewed before it posts.

## Usability risks

- **A missing document is discovered at delivery** - prevention: the checklist with due days lives on the contract card, not only in the inbox; recovery: file it before the slot.
- **Protein drifts out of the band** - prevention: staged nitrogen with the band and guidance visible; recovery: the lot may go feed, and the ticket explains it.
- **A typed attestation is trusted instead of a record** - prevention: gates display "from record" evidence and never a typed pass; recovery: record isolation or sample the lot.
- **Trust risk: a specialty delivery deadline is absent from the deadline feed** - prevention: the contract card always carries its own delivery dates; recovery: the calendar and contract detail.

## Emotional experience and pacing

- **Before:** ambition - the premium is real money for care.
- **During:** meticulous attention to a chain of small evidence.
- **After:** pride when the premium settles; resolve when a lot fails.
- **Peak and ending:** the settlement ticket is the peak; the season margin is the ending. Ambiguity about why a lot failed must be removed.

## Juice and feedback moments

- **Contract signed** (level 2): the contract seals and the delivery calendar appears; reduced motion: static seal; sound: one paper sound, opt-in.
- **Identity gate passes** (level 1): the checklist row ticks with its evidence link; reduced motion: static tick; sound: none.
- **Settlement** (level 3): the ticket lines settle in order and the net counts to its value; reduced motion: final numbers; sound: a coin settle, opt-in.
- **Failed lot** (level 2): a calm amber card naming the failing gate; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the premium be shown as a range before delivery, or only at settlement?
- Which document checklist items should be mandatory versus advisory?
- Is protein best taught with a gauge, or with a stage-by-stage nitrogen plan?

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

## Core dependencies (out of scope)

- Identity gates, premium and failed-lot pricing are engine authority (`specialty-contracts.ts`).
- Refuge checks, seed delivery and saved-trait licensing are engine rules (`inputs.ts`).
- Protein from nitrogen and malting quality are engine models (`crop-quality.ts`).
- Delivery window misses are engine events.
- Specialty delivery deadlines may not appear in the shared deadline feed; the contract card must carry them itself.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-15-scenario-personas-business.md`): desk KPI chrome; inbox receipt with state hash/NAV/entity refs.
- **Still open:**
  - `office-dialog.tsx` has no Specialty Contracts entry, and no Contract screen with Programme, Seed, Production, Identity and Settlement tabs exists.
  - `action-catalog.ts` guides only the specialty settle (`settle-specialty`) and the marketing contract (`sign-contract`); `sign_specialty_contract`, `file_specialty_document`, `record_isolation` and `relicense_seed` are specialist tools.
  - No component renders the programme card, the document checklist with status and due day, or the published document ids; the signed contract record's `documents` array is skipped by the generic record projection (`records.ts:149-165` keeps scalars only).
  - No refuge gate card: seed SKU, seed lot id, refuge acres entered against required, and licence status are shown nowhere, even though `refugeOrderGate` (`inputs.ts:328-340`) enforces them.
  - No protein band card with stages applied, the current estimate against the band and next-stage guidance; `crop-desk.tsx` nutrient gauges are not a protein model.
  - No sprayer hygiene status card, even though the engine tracks it (`sprayer-hygiene.ts:107-140`) and its alerts reach the inbox. - likely addressed - verify
  - No identity panel with isolation map, sample result, cleanout, off-type and malting rows, each with pass/fail and evidence source.
  - No grain lot passport for contract identity evidence; `market-depth.tsx:52-250` `SaleableLots` shows grade, protein, moisture and quotes, and `lot-quality.ts:37-245` adds provenance and traceability, but not contract gates.
  - No delivery calendar that carries specialty slots even when the shared deadline feed does not; `context.deadlines` is the only deadline source and the contract card does not carry its own dates.
  - No season margin view separating premium from seed, nitrogen, isolation, cleanout, compliance, storage and delivery.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
