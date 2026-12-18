# Identity-preserved / malting-barley contract grower - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/25-identity-preserved-contract-grain-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the identity chain is better represented than the prompt's age suggested. The Seed production card shows each lot's approved SKU, purity, isolation metres measured vs required, refuge acres vs required, off-type breach, licence state, cleanout hours logged vs required, and prints "Consequence: Not published - the settlement grades the lot" for failed gates (`src/_astro/src/components/game/seed-production-card.tsx:67-143`). The Sprayer hygiene card shows tank residue, last cleanout day, cleanout cost/labour/water and notice validity (`src/_astro/src/components/game/sprayer-hygiene-card.tsx:104-162`, `:298-330`). `settle-specialty` and `sample_lot` are curated actions (`action-catalog.ts:779-783`, `:919`) and the sale gate enforces traceability (`sale-estimate.ts:197-290`). Missing: there is no Contract screen with Programme/Seed/Production/Identity/Settlement tabs, no delivery calendar with upcoming/delivered/missed states on the contract itself, no document checklist with due days, no malting-nitrogen/protein band view, and no settlement ticket that separates premium, failed-lot discount and feed fallback.

## What the prompt asks for

- A Grain desk with a Specialty Contracts entry and a Contract screen with Programme, Seed, Production, Identity and Settlement tabs.
- Reading programme terms, approved seed, premium, delivery schedule and required documents before signing.
- Signing a contract and filing only documents actually published for it.
- Ordering refuge-compliant seed with real seed-lot identity and relicensing when the saved-trait licence expires.
- Producing to spec: plant against contract/seed lot, stage nitrogen for protein, keep the sprayer clean.
- Preserving identity: record isolation, sample the lot, file cleanout/off-type/malting evidence.
- Settling honestly via IP premium, failed-lot discount or feed fallback on one ticket, with no outlet bypassing gates.
- Learning the margin: premium against seed, nitrogen, isolation, cleanout, compliance, storage and delivery.
- Accessibility: keyboard Contract screen, word-only gates, %/bu/$/acres units, reduced motion, 8th-grade copy.
- A delivery date on the contract card even if the shared deadline feed omits specialty deliveries.

## Current UX support

Legend: yes = complete; partial = reachable but missing the contract frame, preview or recovery; no = absent; n/a = no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grain desk / Contract screen with five tabs | no | n/a | partial | No Contract screen in `office-dialog.tsx:76-242`; Seed card and Sprayer card are separate (`seed-production-card.tsx`, `sprayer-hygiene-card.tsx`). |
| Programme terms, seed SKUs, premium, delivery dates before signing | no | partial | partial | No programme card; `sign_specialty_contract` is a More tools fallback (`action-catalog.ts:2694-2717`). |
| Document checklist with due days | no | partial | partial | Programs desk has timelines generically (`programs-desk.tsx:162-193`), not specialty documents. |
| Refuge-compliant seed with real lot identity | yes | yes | partial | Refuge acres/total and required % on the seed card (`seed-production-card.tsx:111-117`); refuge fields bounded with hints (`action-fields.ts:525-538`). |
| Relicense expired saved-trait licence | yes | yes | partial | Licence state and relicense action wired on the card (`seed-production-card.tsx:119`, `:146-155`; `suggestions.ts:353-359`). |
| Nitrogen/protein against malting band | partial | yes | partial | Nitrogen planner shows MRTN and uptake but says protein is "on the barley field read, not this view" (`crop-desk.tsx:1369-1373`). |
| Sprayer hygiene as evidence, not assumed | yes | yes | partial | Residue load, last cleanout day, cost/labour/water (`sprayer-hygiene-card.tsx:116-154`). |
| Isolation/sample/off-type evidence from record | yes | yes | partial | Isolation measured vs required, off-type breach, purity and cleanout hours on seed card (`seed-production-card.tsx:102-133`). |
| Sample lot / pending result | partial | yes | partial | `sample_lot` action (`action-catalog.ts:919`); no pending chip or expected-day display. |
| Settlement ticket: premium / discount / feed fallback | partial | yes | partial | `settle-specialty` action and settlement path label `Specialty path` (`settlement-preview.ts:431-434`); no three-way ticket. |
| Other outlets enforce identity gates | partial | yes | partial | Sale gate checks traceability and buyer contract (`sale-estimate.ts:197-290`); no cross-outlet statement. |
| Delivery calendar on the contract card | no | partial | partial | No card; specialty deadline may be absent from the shared deadline feed by design. |
| In-dialog receipt with repeat action | partial | yes | n/a | Shared receipt stage and "Do another" (`action-dialog.tsx:115`, `:1065-1137`). |
| Accessibility: word gates, units, reduced motion | partial | partial | n/a | Gate badges carry words (`seed-production-card.tsx:81-93`); no Contract screen to make axe-clean. |

## Gaps

- **No Contract screen.** Programme, Seed, Production, Identity and Settlement are separate or absent; the persona's single chain-of-evidence object does not exist.
- **No programme card or document checklist.** Required documents and due days are never shown before signing; `sign_specialty_contract` is only a specialist action.
- **No delivery calendar on the contract.** The prompt explicitly wants dates carried by the card even when the deadline feed omits them; no such card exists.
- **No malting protein band view.** The planner explicitly defers protein to a barley field read (`crop-desk.tsx:1369-1373`), so nitrogen-to-protein teaching is split across surfaces.
- **No pending sample state.** `sample_lot` exists but there is no "sample sent, result expected day X" chip.
- **No three-way settlement ticket.** The settlement path is labelled (`settlement-preview.ts:434`) but premium, failed-lot discount and feed fallback are not separate lines.
- **Raw ids as labels.** Seed lot, SKU and machine ids print in `font-mono` (`seed-production-card.tsx:76`, `sprayer-hygiene-card.tsx:309-312`).
- **Disabled reason hidden.** Sprayer/seed actions use `title={action.reason}` (`seed-production-card.tsx:146-155` area), invisible on touch.
- **Handbook gap.** Seed refuge and seed purity are defined (`glossary.ts:692-703`) but "identity preserved", "off-type" and "cleanout" are not.
- **AI cockpit generic.** No gate-status/rejection-code view (`AIScreen.tsx:633-645`).

## Proposed UX

- **Contract workspace** inside the existing Grain/Programs desk (no new desk): a Specialty Contracts entry with Programme, Seed, Production, Identity and Settlement tabs. The Programme tab lists premium, approved SKUs, delivery dates and a document checklist with status and due day, drawn from published programme data only.
- **Delivery calendar** on the contract card with upcoming/delivered/missed states, independent of the shared deadline feed; if the engine does not publish a date, print "not published".
- **Seed tab** reuses the Seed production card (`seed-production-card.tsx:67-143`) with refuge acres, required %, licence state and the relicense action; add the seed-lot identity used at planting so a typed attestation is never accepted.
- **Production tab** reuses the nitrogen planner (`crop-desk.tsx:1252-1381`) and adds a malting protein band with current estimate and stage guidance, sourced from the barley field read the build already references.
- **Identity tab** reuses the Sprayer hygiene card (`sprayer-hygiene-card.tsx:104-162`) plus isolation/sample/off-type rows, each with "from record" evidence text and a fix action; no typed pass field.
- **Settlement ticket:** delivered quantity, IP premium, failed-lot discount, feed fallback, fees and net, each marked settled or estimate; end on the shared receipt with "Settle another lot" (`action-dialog.tsx:1129`).
- **Sample chip:** `pending - result expected day X` on the lot until the result lands; the ticket refuses a premium before the sample settles.
- **Season view:** premium against seed, nitrogen, isolation, cleanout, compliance, storage and delivery in the existing season recap.
- **Empty state:** "No contract signed. The programme lists its seed, premium and delivery terms before you commit."
- Progressive disclosure: contract card always; tabs one layer; raw forms in More tools.

## Data and server needs

- Type `desks.seed` and `desks.sprayerHygiene` where currently consumed as generic views (`protocol.ts:2832`, `:2834`); the server already projects SKU approval, purity, isolation, refuge, licence and cleanout (`observation.ts:2849-3017`, `:2665-2816`).
- Publish programme terms, approved SKU list, premium basis, delivery slots with states and required document ids with due days; never invent a document id.
- Publish sample result state with expected day and the settled result when it lands.
- Publish malting protein estimate/band with its stage guidance from the barley field read; an unavailable value stays "unavailable".
- Publish settlement lines split into premium, failed-lot discount and feed fallback with settled/estimate basis (`basis` disclosure at `protocol.ts:4778-4779`).
- Keep RNG-seed redaction (`observation.ts:255-268`); seed lot and sprayer identity stay visible with state, not as bare ids.
- Any engine gate consequence not published stays "Not published" (`seed-production-card.tsx:131-133`), never a guessed discount.

## Accessibility

- Full keyboard path Grain desk → Contract → tabs → dialog → confirm, with focus trap and restore (`action-dialog.tsx:264-285`).
- No colour-only gate: pass, fail, pending and due carry icon and word (`seed-production-card.tsx:81-93`).
- Units always: % protein, bu, $/bu, acres, days, tabular figures.
- Document checklist reads as a list and a table; every gate names its evidence source.
- Reduced motion removes seal/ticket animations; final values remain.
- 8th-grade copy; add handbook entries for identity preserved, off-type and cleanout (`glossary.ts:692-711` has refuge/purity/relicense).
- 360 px: checklist rows stack with status and due day under the document name, ticket lines wrap one per row, 44 px gate-fix buttons, axe-clean, gate accessible name includes evidence source.

## Player mental model and learnability

- **Prerequisites:** a contract is a promise with a spec; identity means keeping the lot separate; nitrogen affects protein; cleanout is evidence, not an opinion.
- **Likely misconception:** the premium is automatic once the contract is signed. The programme card and identity tab must show every gate and its evidence so the premium feels earned.
- **First success:** signing the contract and seeing the delivery schedule appear.
- **Teaching order:** programme → seed/refuge → production/protein → identity documents → settlement.
- **Safe practice:** practice mode; terms readable before signing; settlement previewed before posting.

## Usability risks

- **Missing document discovered at delivery** - prevention: checklist with due days on the contract card, not only the inbox; recovery: file before the slot.
- **Protein drifts out of band** - prevention: staged nitrogen with band/guidance visible; recovery: lot may go feed, ticket explains it.
- **Typed attestation trusted instead of record** - prevention: gates display "from record" and never a typed pass (the seed card already reads persisted state); recovery: record isolation or sample the lot.
- **Trust risk - specialty deadline absent from deadline feed** - prevention: contract card carries its own dates; recovery: calendar and contract detail.
- **Gate fix button disabled with invisible reason** - prevention: row says "no sprayer free" or "licence pending" on its face; recovery: links to sprayer list or licence action.
- **Provisional premium read as settlement** - prevention: mark `(estimate)` until the ticket; recovery: settlement receipt.

## Emotional experience and pacing

- **Before:** ambition - the premium is real money for care.
- **During:** meticulous attention to a chain of small evidence.
- **After:** pride when the premium settles; resolve when a lot fails.
- **Peak and ending:** settlement ticket is the peak; season margin is the ending. Remove ambiguity about why a lot failed.

## Juice and feedback moments

- **Contract signed** (level 2): contract seals and delivery calendar appears; reduced motion: static seal; sound: one paper sound, opt-in.
- **Identity gate passes** (level 1): checklist row ticks with evidence link; reduced motion: static tick; sound: none.
- **Settlement** (level 3): ticket lines settle in order and net counts to value; reduced motion: final numbers; sound: coin settle, opt-in.
- **Failed lot** (level 2): calm amber card naming the failing gate; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the premium be shown as a range before delivery or only at settlement? The current build has no premium surface at all.
- Which document checklist items should be mandatory versus advisory?
- Is protein best taught with a gauge or with a stage-by-stage nitrogen plan? The planner currently defers it.

## Acceptance criteria

- [ ] No JSON/tool names or raw document/seed-lot ids as labels; ids only in checklist disclosures.
- [ ] Expensive/irreversible actions have preview and confirmation (`action-dialog.tsx:115`, `:476-506`).
- [ ] Results visible in journal/inbox and inspectable via Records.
- [ ] Programme card lists required documents, seed SKUs and delivery dates before signing.
- [ ] Specialty delivery date visible on contract card even if the deadline feed omits it.
- [ ] Refuge requirement blocks a short seed order with exact acres (`action-fields.ts:525-538`).
- [ ] Seed-lot identity, not a typed attestation, used at planting.
- [ ] Sprayer cleanout evidence required when hygiene applies (`sprayer-hygiene-card.tsx:116-154`).
- [ ] Identity gates show evidence source and never accept a typed pass.
- [ ] Settlement ticket separates premium, failed-lot discount and feed fallback.
- [ ] Other outlets enforce the same identity gates (`sale-estimate.ts:197-290`).
- [ ] Refuge/nitrogen/quantity bounded, unit-labelled and defaulted from contract/lot.
- [ ] Sign/settle dialogs show obligation and cash before → after, ending in a receipt with repeat.
- [ ] Contract workspace axe-clean, 360 px no overflow, Escape returns focus to gate row.
- [ ] A test names the behaviour: an identity gate renders a pass only from a recorded value.

## Core dependencies (out of scope)

- Identity gates, premium/failed-lot pricing, refuge checks, seed delivery and trait licensing, protein-from-nitrogen and malting quality, delivery-window misses and outlet gating are engine and catalog authority (`src/farmbench/...`). The UI displays persisted gate state and settlement lines only.
- Typing `desks.seed`/`desks.sprayerHygiene` (`protocol.ts:2832`, `:2834`) and adding programme projections are server data needs listed above, not engine changes.
