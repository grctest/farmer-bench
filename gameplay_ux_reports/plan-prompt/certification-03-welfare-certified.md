# Welfare certified - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-03-welfare-certified.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Certification desk already renders a dedicated Welfare certification card with the program terms, activation note, carryover warning, record count, per-herd welfare score with a text band and a meter, and the processor outlet names, and the Animals desk shows the same welfare readout per herd, but there is no processor standing, no explained standing changes, no welfare-specific records drawer, no application or audit timeline, no processor eligibility at sale, and the card prints raw product ids.

## What the prompt asks for

- Welfare as an animal-welfare status tied to processor reputation: a premium at eligible livestock outlets, herd requirements, records and audit.
- Concrete livestock context: herds not fields, processors not grain buyers, welfare scores and standing not acreage.
- Processor standing as a living meter that moves when welfare reputation is recorded, with the cause of each move, so care and market access are visibly linked.
- Honest timing: when a one-year transition means the premium cannot activate in a fresh 365-day run, say "available next season / carryover only" instead of promising an in-year payoff.
- Records, audit, suspension and premium eligibility visible and recoverable at all times.
- Guided Farm: a livestock welfare card in the herd view and plan queue, a processor-relationship card, a herd certification checklist.
- Manual: Records -> Certifications -> Welfare row; herd detail -> Welfare tab; More Tools entries; livestock sale with processor selection.
- AI cockpit: herd welfare checks, record calls, processor sales and standing changes across the run.
- Every herd is a picker (ear-tag and pen names), never an id; record kinds from a list; today's day default; processor control lists only processors with welfare eligibility shown; head counts whole and bounded by the herd; the fee as a ¢ total before Confirm.
- In-dialog receipts: Apply ends with fee once, dated status, activation date and standing unchanged or moved with its cause; each record receipt shows kind, day, evidence and the standing delta once.
- Sale preview puts processor standing beside the premium line, shows a no-premium line with a reason when ineligible, and says when the premium cannot activate this season before Sell is enabled.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Welfare terms visible (8%, 1,500¢/ac, 1 record, 20% audit, 0 yr) | partial | partial | partial | catalog `certifications.json:60-83`; `WelfareCard` `certification-desk.tsx:294-406`; view `observe-views.ts:1087-1154`; observation type `observe.ts:2558-2594` |
| Tied to herds and processors, not fields | partial | partial | no | herd panel with species and score (`certification-desk.tsx:362-402`); processor outlets listed as names (`:351-356`); products shown as raw ids (`:337-349`) |
| Processor standing as a living meter with causes | no | no | no | no standing field in the view (`observe-views.ts:1087-1154`); buyer standing exists only for market counterparties (`buyer-card.tsx:35-73`) |
| Herd welfare score with band and meter | partial | yes | partial | `WelfareCard` progress `certification-desk.tsx:387-392`; Animals desk readout `animals-desk.tsx:2961-3025`; `welfareReadout` `herd-plan.ts:1661-1690` |
| Honest activation timing / carryover | partial | partial | no | `activationNote` and carryover warning `certification-desk.tsx:329-336`; note from `certificationActivationNote` `certifications.ts:214-230` |
| Apply with fee and dated status | partial | partial | partial | curated `certification` action `action-catalog.ts:1125-1129`; fields `action-fields.ts:847-863`; engine `tools/registry/certification.ts:82-250` |
| Herd picker with ear-tag/pen names, head bounds | no | no | no | wizard offers fields only (`program-application-wizard.tsx:26-41`, `:190-225`); herd id rendered `font-mono` (`certification-desk.tsx:374`) |
| Log welfare records with evidence | no | partial | partial | `log_certification_record` (`tools/registry/certification.ts:257-390`); not curated; card shows only `n/expected` (`certification-desk.tsx:357-361`) |
| Audit status, window, result, suspension | partial | partial | no | audit badge only (`certification-desk.tsx:313-315`); seeded schedule in `get_certifications` (`tools/registry/certification.ts:40-75`); reinstatement deadline `observe-alerts.ts:760-765` |
| Sale premium only when eligible with a reason | no | no | no | resolved at sale `certifications.ts:1050-1200`; processor-outlet gate `certifications.ts:290-300`; result only `logistics.ts:2091-2105` |
| Processor selection with eligibility | no | partial | no | processor list exists in the catalog (`markets.json` processors) but no client picker shows welfare eligibility |
| Timeline of application, records, audit, sale | no | no | partial | decision trace groups tool calls (`decision-trace-panel.tsx:120-230`); no welfare timeline |
| Receipt with standing cause and delta once | no | no | no | receipt stage exists (`action-dialog.tsx:86-90`); no standing delta to show |
| Guided welfare card / processor relationship card | no | no | no | `suggestions.ts` has no welfare entry; card lives only in the office desk |

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

## Gaps

- The processor relationship is a list of names, not a relationship. `processorOutlets` is every catalog processor rendered as `join(', ')` (`certification-desk.tsx:351-356`, built `observe-views.ts:1135-1138`), with no standing, no band, no recent changes and no per-processor eligibility.
- The per-herd `premiumMultiplier` is projected (`observe.ts:2583`) and read by the card's parser (`certification-desk.tsx:222-292`) only to be dropped - the herd panel never shows what each herd's welfare is worth at the processor.
- Raw ids on a player surface: the covered products print `cull-cow`, `graded-carcass` and similar ids as badges (`certification-desk.tsx:337-349`), and the herd rows print `herd.herdId` in monospace (`:374`).
- Records are a raw tool. There is no welfare records drawer and no `Add record` on the card; `log_certification_record` (`tools/registry/certification.ts:257-390`) is not curated, and the receipt cannot show a standing delta that the model does not compute.
- No application flow of its own: Apply uses the generic program wizard with field-only acreage (`program-application-wizard.tsx:26-41`), which contradicts a herd-scoped program, and the fee total is never shown.
- No audit experience: the card shows a percentage badge, not the window, last result or suspension recovery; `get_certifications` already computes the seeded schedule (`tools/registry/certification.ts:460-472`) but the desk does not read it.
- No sale-side welfare story: the premium is resolved inside the sale (`certifications.ts:1050-1200`) and reported only in the result (`logistics.ts:2091-2105`); no preview line, no no-premium reason, no processor standing beside the price.
- No timeline: the card is a static summary, so the player cannot review when the application, records, audit and sale happened in order.
- The Guided Farm has no welfare card and no processor-relationship card; the only welfare affordances are the office desk card and the Animals desk readout.

## Proposed UX

- **Herd welfare card** (Animals desk and Certification desk share it): herd picker at the top (ear-tag and pen name), welfare score with a text band and a progress element, `meets standard / below standard`, the covered products in human words, and one primary action.
- **Processor relationship panel**: one row per processor with `Welfare eligible` or `Not eligible`, a standing meter with band words (`trusted / neutral / strained`), and a dated change list (`+4 after a welfare record and a clean audit · day 88`); every row explains what moves it.
- **Application dialog**: herd summary (species, head, welfare score), fee as a ¢ total, records required, audit chance, and the plain activation sentence - "Your premium cannot activate in this season; it carries into the next" when the engine says carryover-only.
- **Welfare records drawer**: records by kind and day with evidence and a completeness chip; `Add record` opens a herd-scoped form with kind list, today's day and evidence picker.
- **Livestock sale preview**: base price, `Welfare premium X%` line only when records are complete and the processor is eligible, processor standing beside it, and an explicit `No welfare premium at this processor` line with the reason and a link to eligible processors.
- **Timeline**: application, record, audit and sale events in order, each with its day and its effect on standing.
- **Primary flow:** open a herd -> read welfare and processor standing -> apply with the honest activation date -> log a welfare record and watch standing move with its cause -> check the audit panel -> sell to an eligible processor with the premium as its own line.

## Data and server needs

- Publish processor standing (score, band, recent changes with day and cause) per processor and herd, or state that it is not modelled; today only `processorOutlets[{id,name}]` exists (`observe-views.ts:1135-1138`, `observe.ts:2581-2584`).
- Surface each herd's `premiumMultiplier` (`observe.ts:2583`) in the card and the sale preview instead of discarding it.
- Expose the seeded audit schedule, next audit day, last result and suspension fields (`tools/registry/certification.ts:460-472`; `certifications.ts:130-180`).
- Provide a herd picker projection (herd id, ear tag, pen name, species, head) instead of a raw id (`certification-desk.tsx:374`).
- Curate `log_certification_record` with a herd picker and evidence prefill (`tools/registry/certification.ts:257-390`).
- Pre-sale eligibility and withheld reason per processor from `resolveCertificationSale` (`certifications.ts:1050-1200`), including the processor-outlet gate (`certifications.ts:290-300`).
- Type the `credentials` slice instead of `unknown` (`protocol.ts:1410`) and add `startedAt`, `certifiedAt` and days remaining.
- Human labels for covered products come from the product catalog rather than the raw `product_ids` list.

## Accessibility

- Standing is a label plus meter plus words, never colour alone; the meter is a progress element announced as "Standing 72 of 100, trusted".
- The herd picker is a searchable list with ear-tag and pen names, not an id input.
- Premium and fee figures use tabular numerals with `%` and `¢` units.
- The processor list is a native select or a table with a labelled header; the recent-change list is text.
- Keyboard: Escape closes the application dialog and returns focus to the welfare card; Enter in a records row opens the record form; the audit banner is reachable from the event rail.
- At 360 px the herd card's meter and record rows stack with no horizontal overflow; Apply and Add record stay 44 px targets; reduced motion removes meter animation.
- The sale premium line is announced as "Welfare premium, X percent" and the standing band as its word, not its colour.

## Player mental model and learnability

- **Prerequisites:** the student knows herds are sold to processors and that animal treatment affects a buyer's trust.
- **Likely misconception:** welfare certification is about fields and grain buyers like organic. The card must frame herds, welfare scores and processors from the first line, and never show an acre control.
- **First success:** log one welfare record and watch the processor standing meter move with an explained cause.
- **Teaching order:** herd welfare status, processor standing, application and records, the audit, then the premium at a livestock sale.
- **Safe practice:** the card appears with the first herd; standing and audit panels are readable without applying, and the Guided card explains the herd-to-processor link before any fee.

## Usability risks

- **Expecting the premium in-year** - prevention: the application states the activation date honestly, including carryover-only; recovery: the timeline shows when it can activate.
- **Selling to an ineligible processor** - prevention: the sale preview shows the premium line only when eligible; recovery: the row explains why and lists eligible processors.
- **Standing changes with no explanation** - prevention: each change lists its cause and date; recovery: the relationship panel keeps the recent-change history.
- **Duplicate application** - prevention: Apply is disabled once status exists; recovery: the refusal links to the existing status with no second charge.
- **The standing meter is farmed as a score** - prevention: the band is words and every change names its event; recovery: the panel shows the event behind each move.
- **A missing premium line reads as zero premium** - prevention: an ineligible processor prints "No welfare premium at this processor" with the reason; recovery: the line links to the missing record or the eligible processor list.

## Emotional experience and pacing

- **Before:** pride in how the animals are kept.
- **During:** diligence - records, audits, keeping the processor relationship healthy with visible causes.
- **After:** recognition when the premium applies, or clarity when it cannot yet.
- **Peak and ending:** the first premium livestock sale is the peak; the standing review is the ending. Remove defensiveness - welfare should feel earned, not arbitrary.

## Juice and feedback moments

- **Standing up** (level 2): the meter nudges up a band with a dated cause line settling in; reduced motion: instant band and cause; sound: none.
- **Premium sale** (level 2): the sale preview adds the welfare premium as its own line under the base price; reduced motion: final figures; sound: none.
- **Audit result** (level 1): a persistent, reviewable banner; reduced motion: same; sound: none.

## Open questions

- Does processor standing feel like a relationship or another bar?
- Is a carryover-only premium honest enough to keep students engaged?
- Which welfare record kinds are meaningful to a student without a real animal in front of them?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands that welfare is tied to herds and processors, not fields and grain buyers.
- [ ] Processor standing is visible and each change is explained with a cause and date.
- [ ] The premium is shown only on eligible outlets with complete records, with an explicit no-premium line and reason otherwise.
- [ ] Activation timing is honest when the transition cannot finish this season.
- [ ] Audit and suspension are persistent and recoverable.
- [ ] Duplicate applications never charge twice.
- [ ] Herd and processor inputs are pickers with human labels; head counts are whole and bounded; no id is typed.
- [ ] Apply and each record end in an in-dialog receipt (fee once, activation date, standing cause), and the standing delta is shown once.
- [ ] Covered products read as human names, never raw ids.
- [ ] At 360 px the welfare card and records drawer do not overflow horizontally, and axe is clean with the application dialog open.

## Core dependencies (out of scope)

- Transition-year accounting that can make the premium unreachable in a fresh run is core-owned (`certifications.ts:189-210`); the UI discloses it, never hides it.
- Processor welfare scoring and premium settlement are core/catalog concerns (`certifications.ts:1050-1200`); the UI reads and explains them.
