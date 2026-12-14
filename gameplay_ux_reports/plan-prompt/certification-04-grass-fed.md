# Grass-fed certification - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/certification-04-grass-fed.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported: the claim is now real end to end in the engine - grass-fed scopes grazed ruminant products, enrols on grazing or forage evidence, pays a non-prorated 10% at processor outlets and projects a bounded card with terms, eligibility, products, dated records and a pasture summary - but the paddock-map layer, persisted grazing-bout history, sale-preview premium line, grazing-record reminder and AI-cockpit evidence the prompt centres on are still absent.

## What the prompt asks for

- Present grass-fed as a pasture-based livestock claim: enrolment gated on grazing and pasture state, grazing records that persist for audit, and a premium on eligible outlets.
- Make the evidence concrete: paddocks, grazing days, stocking, rotation notes and the herd involved.
- Show the premium where it is real and explain where it is not, disclosing honestly when a one-year transition makes it carryover-only.
- Keep records, audit, suspension and the sale premium visible and recoverable.
- Teach the stewardship link: better pasture records support the claim and the player's understanding of their rotation.
- Guided Farm: a "Grass-fed claim" card in herd and pasture views, a grazing-record reminder, and a premium preview at the first livestock sale.
- Manual: Records → Certifications → Grass fed row, pasture detail → Grazing log, certification/record tools in the More Tools index, and the livestock sale screen.
- AI cockpit: the model's grazing checks, record calls, audit events and eligible-processor sales.
- Failure stays non-destructive: not eligible, premium not active, missing record, ineligible outlet, audit suspension and duplicate application each name the next action.

## Current UX support

Legend: yes = a dedicated, legible path in that mode; partial = raw data or a generic form exists; no = nothing player-facing.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grass-fed card with status and terms | partial | no | no | The card renders only inside the Certification desk (`certification-desk.tsx:564-826`, wired at `:850-853,1003-1011`); herd and pasture views never show it, and Manual has no desk at all |
| Eligibility from pasture or grazing state | partial | partial | no | Eligibility line from the shared gate (`certification-desk.tsx:618-622`); gate is grazing herd, forage fields or forage crop stand, no covered acreage (`certifications.ts:476-494`); also listed via `eligibleCrops` (`certification.ts:421-425`) |
| Covered ruminant products and outlet rule | partial | no | no | Product badges (`certification-desk.tsx:631-644`) from `product_ids` (`certifications.json:96`); processor-outlet withholding is engine-only (`certifications.ts:303-308`); no processor list on the card (`certification-desk.tsx:424-446`) |
| Grazing-log rows with paddock, herd, days, evidence | partial | partial | no | Records table shows date, kind, herd, field only (`certification-desk.tsx:656-702`) from a 12-record slice (`observe-views.ts:1130,1176-1184`); filing is the generic `log_certification_record` tool (`certification.ts:257-281`) |
| Season summary of grazing days | no | no | no | Summary counts records by kind, not grazing days per paddock (`certification-desk.tsx:694-700`); no grazing-bout history exists (`observe-views.ts:1212-1216`) |
| Pasture board summary and link | yes | partial | no | Paddock table with rest, residual, rotation plus "Open pasture board" (`certification-desk.tsx:703-802`); full board in the Animals desk (`animals-desk.tsx:2178-2296,2489-2572`) from `PastureDeskView` (`protocol.ts:1513-1525`) |
| Paddock map with grazing shading | no | no | no | `FarmBoard` draws fields, herds and buildings only (`farm-board.tsx:127-145,251,302`); no pasture layer or legend |
| Apply with fee, records, audit and activation note | partial | partial | partial | Activation note and badges (`certification-desk.tsx:588-630`); generic wizard previews an existing program record, not catalog terms (`program-application-wizard.tsx:52,87-135`); fee/audit from `certifications.json:90-97` |
| Premium line at livestock sale | no | no | no | Engine pays it (`registry-livestock-sales.ts:931-944,1242-1245`) and returns `certificationPremiumPct` (`:1626`), but no component in `src/_astro` reads it |
| Outlet reason when premium is absent | no | no | no | Withheld sentence only as a generic notice (`certifications.ts:1186-1208`; notices tab `journal-panel.tsx:31,151`); milk alternates are the only non-processor path (`dairy-operations.ts:848-857`; `registry-livestock-sales.ts:925-940`) |
| Audit and suspension panel | partial | partial | no | Audit section is field-driven from a selected record (`programs-desk.tsx:275-347`); expiry/reinstatement deadlines (`observe-alerts.ts:739-760`); no suspension banner on the card |
| Duplicate application guard | no | partial | no | Engine returns `ALREADY_ENROLLED` with the application id (`certification.ts:121-134`); the desk neither disables Apply nor links to it |
| AI evidence beside each call | no | no | partial | Trace shows tool names only (`decision-trace-panel.tsx:134-142`); no certification detail in the cockpit |

## Gaps

- The card lives only in the Certification desk; the prompt asks for it in herd and pasture views, and the Animals desk shows welfare standing but never grass-fed (`animals-desk.tsx:2699-2716`).
- No season log of grazing bouts exists to audit: a herd keeps its last graze day and a paddock its rest, residual and parasite state, as the projection itself states (`observe-views.ts:1212-1216`).
- A grazing move cannot corroborate a record; herd evidence needs a dated husbandry procedure (`certifications.ts:538-561`), so the log is filled by hand with no link from the paddock row.
- The premium is invisible at sale: the settlement multiplies the quote (`registry-livestock-sales.ts:1242-1245`) but no UI separates base price from the badge line, and the withheld reason is buried in the notices feed.
- Processor-outlet withholding is only exercised for milk; cull-cow, lamb and wool sales pass `processorOutlet: true` unconditionally (`registry-livestock-sales.ts:925-940`), and the card lists no outlets at all.
- No grazing-record reminder, no duplicate guard, no suspension/recovery banner on the card, and no map shading or text alternative.
- The application wizard cannot teach an unenrolled program's terms because it reads existing program records (`program-application-wizard.tsx:52`).

## Proposed UX

- **Grass-fed card** stays the hub but is promoted into the Animals → Pasture section beside the rotation board, with the desk card as the detailed view: status, `10% premium · $12/acre · 1 record/yr · 20% audit`, activation sentence, eligibility line, product chips and the covered outlet list.
- **Primary flow:** a grazing move on the rotation board ends with a prompt "File grass-fed record for H-001 on P-2, day 132?"; confirming opens a prefilled record form (herd, paddock, date, kind `grazing`, evidence note), the dated procedure is written to the herd, the record is filed, and the card's records counter and season tally update in one beat.
- **Grazing log** becomes a real season table: date, paddock, herd, days, residual, evidence chip, and a missing chip when a move has no record; a footer tallies grazing days per paddock against the paddock map's shading values.
- **Pasture map** gains a grazing-history layer keyed to days grazed per paddock, a four-step legend, and a text list carrying the same numbers; selecting a paddock filters the log and the board.
- **Application dialog:** choosing Grass-fed shows catalog terms before any record exists - fee times acres, record obligation, audit chance, the activation sentence and the covered products - then the state gate's pass/fail line (`certifications.ts:476-494`).
- **Sale preview:** on the livestock sale screen, show base quote, `Grass-fed +10%` only when the certification resolves, the outlet line ("processor outlet: premium pays" / "donation: no premium"), and the proration basis sentence (`certifications.ts:1099-1103`).
- **Duplicate handling:** when a status exists the Apply button is disabled and replaced by "View existing application CERT-G" linking to the record.
- **Audit panel:** window, chance, last result, suspension state and recovery list on the card itself, not only under a selected record.
- **AI cockpit:** each certification tool call expands to its arguments and result fields (program, product, premiumPct, withheld reason) instead of a tool name alone.

## Data and server needs

- `TurnContext.grazingLog[]`: paddockId, herdId, startDay, endDay, days, residualCm, evidenceRecordId, complete - the persisted history the engine does not keep today.
- Sale-result plumbing for `certificationPremiumPct`, `prorationBasis`, `premiumWithheldReason`, `processorOutlet` and the outlet name, already computed (`certifications.ts:1022-1035,1216-1226`) but unread by the client.
- `grassFedCertification.processorOutlets[]` mirroring the welfare projection (`observe-views.ts:1113-1116`), plus per-product coverage so wool and lamb can state their outlet.
- A per-application suspension/audit slice (`status`, `suspendedUntilDay`, `lastAuditPassed`) beside the existing expiry deadlines (`observe-alerts.ts:739-760`).
- Duplicate state on the action view (`existingApplicationId`) so the desk can disable Apply without parsing the error.
- Keep the audit seed and RNG state private; publish chance, window and past results only.

## Accessibility

- Paddock selection is a searchable list as well as a map; the map layer has a text alternative listing paddock, days grazed and rest.
- The grazing log is a real table with column headers, tabular dates and a caption; record rows are keyboard-reachable and the filing prompt is an `aria-live` status.
- Units are always present: `ac`, `cm`, `kg/ha`, `%`, `¢/acre`, `head`.
- Eligibility and audit states are text ("grazing herd: yes · pasture: 12 ac"), never colour alone.
- The sale preview line is read as text in the ticket, not implied by a larger number.
- Reduced motion disables map shading transitions and the record-row highlight (`juice-theory.md` §15); sound stays off with a visual twin for every beat.

## Player mental model and learnability

- **Prerequisites:** the student knows cattle graze pasture and that a premium is a higher price at some buyers.
- **Likely misconception:** grass-fed is a label you buy. The card must keep saying the claim is about grazing evidence, which the gate and the activation note now enforce (`certifications.ts:220-222,476-494`).
- **First success:** after one grazing move, file the prefilled record and watch the card move from "0/1 records" to "1/1 · complete" with the season tally at 1.
- **Teaching order:** see the herd on pasture → read eligibility → apply and pay → file records across the season → meet the audit → collect the premium at a processor sale.
- **Safe practice:** it appears with the first grazing herd, the pasture board is read-only before a move, and the first season is for building the log, not chasing the premium.

## Usability risks

- **Assuming the badge pays on grain** - prevention: product chips and the "livestock products only" line on the card; recovery: the sale preview shows no badge line on a grain ticket.
- **Assuming the premium applies at any buyer** - prevention: processor-outlet line in the sale preview; recovery: the withheld notice names the reason and the outlet.
- **Missing a grazing record** - prevention: a prompt after each move and a missing-chip in the log; recovery: the sale ticket names the paddock and date range needed.
- **Trust risk: confusing the base quote with the premium** - prevention: separate lines and the proration-basis sentence; recovery: the ticket shows the applied percentage and the multiplier used.

## Emotional experience and pacing

- **Before:** ownership of a pasture and a herd, and curiosity about what the label is worth.
- **During:** the season-long habit of logging rotations, carried by the pasture board the player already uses.
- **After:** a claim earned by evidence, not asserted - the card's records-complete state is the proof.
- **Peak and ending:** the audit-ready moment is the peak; the first eligible sale with a separate premium line is the ending. Remove tedium by filing from the move, not from a tool index.

## Juice and feedback moments

- **Grazing record filed** (level 2): the log row rises in, the paddock's days-grazed shading extends, and the records counter settles; reduced motion: row and final numbers only; sound: none.
- **Season tally** (level 2): grazing days accumulate per paddock into the season total with tabular figures; reduced motion: static table; sound: none.
- **Premium sale** (level 2): the tiered ticket reveals `Grass-fed +10%` under the base line and the net settles exactly; reduced motion: final figures; sound: none.
- **Eligibility flips to ready** (level 1): the eligibility line changes text and icon; reduced motion: same text change; sound: none.

## Open questions

- Is a paddock map with days-grazed shading enough motivation to keep a grazing log all season, or does the audit risk need to be visible daily?
- Do students distinguish grass-fed (pasture evidence) from welfare (animal-treatment evidence) when both cards sit in the same desk?
- Should the log be auto-filled from the player's own pasture moves once grazing-bout history exists?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands that grass-fed is about pasture and grazing evidence, not just a label.
- [ ] Grazing records can be logged with evidence and appear in a season summary.
- [ ] The premium appears only on eligible outlets with complete records, as a separate sale line.
- [ ] Activation timing is honest when the transition cannot finish this season.
- [ ] Audit and suspension are persistent and recoverable from the card.
- [ ] Duplicate applications never charge twice and link to the existing status.

## Core dependencies (out of scope)

- Per-animal diet and forage share, persisted grazing-bout history, and a grazing move corroborating a certification record are engine record rules (`observe-views.ts:1212-1216`; `certifications.ts:538-561`).
- Live-head auction and cull premium parity is not implemented; cull-cow, lamb and wool sales do not exercise the outlet rule today (`registry-livestock-sales.ts:925-940`).
- Transition-year accounting, premium settlement and audit seeding stay core-owned; the UI displays them honestly (`certifications.ts:1043-1226`).

## Progress (2026-12-13)


- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-11-finance-programs-land-and-competitors.md`):
  - certification/program matching
- **Still open** (this report's own Gaps):
  - The card lives only in the Certification desk; the prompt asks for it in herd and pasture views, and the Animals desk shows welfare standing but never grass-fed (`animals-desk.tsx:2699-2716`). - _core-blocked_ (partial plan: Needs core work - livestock certification mapping and NPC market design)
  - No season log of grazing bouts exists to audit: a herd keeps its last graze day and a paddock its rest, residual and parasite state, as the projection itself states (`observe-views.ts:1212-1216`). - still open
  - A grazing move cannot corroborate a record; herd evidence needs a dated husbandry procedure (`certifications.ts:538-561`), so the log is filled by hand with no link from the paddock row. - _likely addressed - verify_ (wave: "certification/program matching")
  - The premium is invisible at sale: the settlement multiplies the quote (`registry-livestock-sales.ts:1242-1245`) but no UI separates base price from the badge line, and the withheld reason is buried in the notices feed. - still open
  - Processor-outlet withholding is only exercised for milk; cull-cow, lamb and wool sales pass `processorOutlet: true` unconditionally (`registry-livestock-sales.ts:925-940`), and the card lists no outlets at all. - still open
  - No grazing-record reminder, no duplicate guard, no suspension/recovery banner on the card, and no map shading or text alternative. - still open
  - The application wizard cannot teach an unenrolled program's terms because it reads existing program records (`program-application-wizard.tsx:52`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
- **Ledger/partial-plan mismatch (human decision):** `LEDGER.json` says Partially supported · open, while the partial plan lists this report under Needs core work (livestock certification mapping). Treat the core blocker as real until the ledger is regenerated.
