# Certified-organic + ecosystem-services farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/09-certified-organic-ecosystem-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - two desks carry most of the compliance surface (Certification with a program table, welfare and grass-fed cards, and deadlines at `certification-desk.tsx:826-1179`; Programs with per-record financials, timeline, spot-check, audit and NAV delta at `programs-desk.tsx:115-451`), but the records ledger has no source chip or coverage, ecosystem enrollment and verification have no UI, clawback is never shown to the player, and no season reconciliation ties fees, premiums, credits and clawbacks to NAV.

## What the prompt asks for

- See where you stand: transition days, whether a certification is reachable this run, record gaps, credit status, program conflicts and every deadline on one wall.
- Certify: apply, understand organic transitional versus multi-year organic, pass the audit, and earn the premium it promises.
- Keep records: file every practice, let completed work orders log themselves, and know which evidence an inspector will accept.
- Sell certified: the premium only for eligible crops with complete records, at every outlet.
- Earn ecosystem credits: enroll, verify, settle, and live with measurement uncertainty, permanence clawbacks and expiry.
- Use programs: grants, acreage reports, required documents, and no stacking of one practice in two programs.
- Close the loop: reconcile fees, record labour, registry fees, premiums, credits, program payments and clawbacks to cash and NAV.
- A Programs desk, a Certification desk, an Ecosystem desk and a Journal deadline wall; field practice badges; suggestion cards ("Your audit is in 5 days and 2 records are missing").
- Long regulation text collapsed with a plain-language summary; keyboard-sortable tables; units and tabular figures; no colour-only deadline state; reduced motion removes count-ups.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One status wall: transition, reachability, gaps, credit, conflicts, deadlines | partial | partial | partial | Certification chips count certs, audits, premiums and records (`certification-desk.tsx:844-854`); Programs stat chips count applications, certs, leases and deadlines (`programs-desk.tsx:522-527`); no "unreachable this run" flag and no single wall |
| Apply for certification with the transition explained before the fee | partial | partial | partial | Guided application wizard (`certification-desk.tsx:909-912`, `program-application-wizard.tsx`); transition is a column of years (`certification-desk.tsx:955`); the welfare card says "Carryover only: the transition cannot finish inside this run" (`:332-336`) but only when the projection already knows |
| Records ledger with source chip and coverage | no | partial | no | Records are read through the generic `RecordsDialog` (`records-dialog.tsx:1-80+`); no coverage meter and no "filed by you vs recorded automatically" chip anywhere |
| Pass the audit and read the result | partial | partial | partial | Programs audit card reads status, records complete, expected/missing, premium, fee, audit day and days left (`programs-desk.tsx:275-374`, `program-plan.ts:476-553`); the audit itself is a generic specialist action |
| Sell certified premium at every outlet | partial | partial | partial | Premium line kinds exist in settlement previews (`settlement-preview.ts:73,143,224`) and group under Adjustments (`market-depth.tsx:468-528`); no certification gate on the lot card, and `credentials` is `unknown` (`protocol.ts:1410`) |
| Ecosystem enroll / verify / settle | partial | partial | partial | Only `Settle ecosystem credits` is a catalog verb (`action-catalog.ts:1282-1287`, fields `action-fields.ts:897-900`); `Ecosystem credits` is a generic slice on the Market desk (`market-desk.tsx:1069-1073`); no enroll or verify surface |
| Cancel an enrollment and state the clawback first | no | no | no | `LandEnterpriseDeskView` publishes `clawbackPreviews` and bands (`protocol.ts:1941-1953`) but no desk renders it; the only use is an easement count in the People KPI (`office-dialog.tsx:421-436`) |
| Stacking conflict visible before applying to a second program | partial | partial | partial | Program hints come from an untyped `sales.programHints` (`protocol.ts:1414`) and show an enabling tool (`programs-desk.tsx:565-599`); the wizard previews a plan, never a cross-program conflict |
| Deadline wall with owner and enabling action | partial | partial | no | Related deadlines on both desks (`certification-desk.tsx:1134-1157`, `programs-desk.tsx:681-727`); `deadlines` is `readonly unknown[]` (`protocol.ts:4151`) and no row has an owner |
| Season reconciliation of fees, premiums, credits and clawbacks to NAV | no | no | no | Only per-record NAV before/after (`program-plan.ts:564-...`); no season card in Finance or Programs |
| Suggestion cards for record gaps and audit countdowns | partial | n/a | no | `buildSuggestions` surfaces deadline and alert entries (`suggestions.ts:428-440`); no record-gap or audit-countdown card with an enabling action |
| Empty state that teaches the records habit | partial | n/a | no | The hub lists empty when nothing matches; not the "start with a records habit" teaching state |
| Glossary for transition, permanence, program-year | partial | partial | partial | `Premium` (`glossary.ts:383`), `Easement` (`:489`), `Clawback` (`:721`) and `Reserve` (`:831`) exist; no transition, permanence or program-year entry |
| Long regulation text collapsed with a plain summary | no | no | no | A record's `detail` is a plain string (`protocol.ts:1044-1057`); no collapsible regulation source with a summary |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `credentials`, `programHints` and `ecosystem` are all `unknown` on the wire (`protocol.ts:1410-1418`) and only bounded server-side, so no desk can type the certification premium, the stack conflict or the credit state.
- The ecosystem desk the prompt asks for does not exist; enrollment, verification, the estimate-to-settled step and expiry have no screen, and `eco-credits` is a single settle verb (`action-catalog.ts:1282-1287`).
- Clawback is projected (`LandEnterpriseDeskView`, `protocol.ts:1941-1953`) yet never rendered, so a player can end an enrollment without ever seeing the number the prompt insists on.
- `records-dialog.tsx` is a flat record reader: no coverage by category, no gap between work completed and evidence filed, and no source chip distinguishing machine-filed from player-filed entries.
- The certification table gives transition in years (`certification-desk.tsx:955`) but never says "unreachable this run, 96 days left", so a student can pay a fee for a certificate that cannot finish.
- Related deadlines are plain text rows without an owner or an enabling action (`certification-desk.tsx:1134-1157`).
- The organic premium is only visible if the settlement preview happens to carry a premium key; there is no "why the premium did or did not apply" line and no outlet-by-outlet eligibility.
- No season reconciliation: `programFinancials` groups payment, AGI, limit, premium and clawback per record (`program-plan.ts:256-305`), but nothing sums them against cash and NAV for the year.
- Stacking conflict is never computed for the player: `programHints` carries an id and an enabling tool only (`programs-desk.tsx:484-500`).

## Proposed UX

- **Certification card (top of the Certification desk):** status, a transition countdown in days, an "Unreachable this run" flag with the reason and days left, audit date, record requirements met/expected, and the premium it would pay. A muted next-season plan link sits under an unreachable card.
- **Records ledger:** a drawer grouped by day with a source chip (`Filed by you` / `Recorded by the crew`), coverage rings by category (soil, pest, inputs, sales), and a gap row "3 work orders completed, 1 evidence entry filed" with a File button that opens the record action prefilled.
- **Deadline wall:** one sortable table (keyboard headers) with kind, due date, countdown, owner (you or a crew role) and an enabling action button; overdue rows use text plus icon, never colour alone.
- **Ecosystem market cards:** annual versus seasonal, enrolled fields, verification status, estimated versus settled credit on separate lines, clawback exposure and expiry; Enroll, Verify and Settle verbs; Cancel states the clawback amount in the dialog before confirm.
- **Program cards:** eligibility, payment day, required documents with their gate, and a stacking-conflict badge computed before the apply button is enabled.
- **Sale premium line:** on every ticket, show base price, certified premium as its own line with the reason it applied or was withheld, and the record that earned it.
- **Season reconciliation:** a Programs/Finance card with fees, record labour, registry fees, premiums, credits, program payments and clawbacks as settled rows ending on the NAV delta; an unproven attribution reads "not enough settled data yet".
- **Primary flow:** deadline wall -> audit countdown -> missing record -> file it -> coverage rises -> apply -> preview fee, transition and premium -> confirm -> audit -> premium posts on the next eligible sale -> reconciliation.
- **Empty state:** "No certification yet. Start with a records habit; the Certification desk explains the transition before you apply." with two buttons (File a record, Read the transition).

## Data and server needs

- Type `credentials`, `programHints` and `ecosystem` (`protocol.ts:1410-1418`) into `CertificationDeskView`, `ProgramHintView` and `EcosystemDeskView`; keep `redactSeeds`.
- Add record `source` (`player` / `crew` / `engine`) and per-category coverage to `EntityRecordView` (`protocol.ts:1044-1057`) so the ledger can show both.
- Publish per-certification transition `daysRemaining`, `reachableThisSeason` and the reason, plus premium eligibility per lot.
- Project `LandEnterpriseDeskView` (`protocol.ts:1941-1953`) into the Land desk with its clawback previews instead of an easement count in a KPI (`office-dialog.tsx:421-436`).
- Type `deadlines` (`protocol.ts:4151`) with `kind`, `dueDay`, `daysUntil`, `owner`, `enablingTool` and `affectedIds`.
- Expose the stacking conflict and the compatible alternative as structured fields on the program hint, not free text.
- Extend `PreviewResult.details` for certification applications with fee, transition, premium and clawback risk so the Review stage renders them in the ticket (`action-dialog.tsx:983`).
- No new engine math: every value above is already computed; the work is projection and typing.

## Accessibility

- Keyboard path: Office -> Certification desk -> record list -> deadline table (sortable headers) -> action dialog -> confirm; focus is trapped in dialogs (`action-dialog.tsx:137`) and restored to the row.
- Deadlines use text and dates, never colour alone: "Due in 3 days - audit window", matching the certification table's text-first cells.
- Money and percentages carry units and tabular figures; estimates stay visually distinct from settled values (`MetricGauge` estimate tag, `game-ui.tsx:136-192`).
- Long regulation text is collapsed by default with a plain summary and an expandable source.
- Tables are keyboard-sortable and the whole flow works without a pointer.
- Reduced motion removes count-ups; the final coverage and payment values always appear (`juice.ts:8-12`).
- 360 px: the deadline wall wraps one requirement per row, the records ledger becomes cards, and no regulation table forces page overflow.
- 8th-grade copy; "transition", "permanence" and "program-year" get first-use glossary entries.

## Player mental model and learnability

- **Prerequisites:** the student knows rules exist, records matter, and a certificate is not the same as a cheque.
- **Likely misconception:** that certification is a one-time badge and credits are free money. The desk must show the transition clock, the audit, the verification and the clawback as one continuous chain.
- **First success:** filing the first complete record set and watching coverage rise.
- **Teaching order:** read the deadline wall -> file records -> apply for certification -> sell a certified lot -> enroll a credit -> close a program document.
- **Safe practice:** practice mode; applications are previewed and can be withdrawn before submission; no clawback is charged without a confirmation that states it.

## Usability risks

- **The premium is expected this year but the transition needs years** - prevention: the certification card says "Unreachable this run" with days remaining before the fee; recovery: a next-season plan card.
- **A machine-filed record is trusted as inspector evidence** - prevention: every entry carries a source chip; recovery: file the human entry the inspector wants.
- **A clawback is discovered after leaving a market** - prevention: the cancel dialog states the amount; recovery: stay or settle first.
- **A stacking conflict is found only at payment** - prevention: the program card shows the conflict before applying; recovery: close or switch the conflicting program.
- **Trust risk: an estimated credit is read as settled** - prevention: estimates are labelled and visually distinct; recovery: the settlement line shows the final number.
- **The cancel-enrollment dialog has no Escape** - prevention: Escape closes with the clawback guard and focus returns to the enrollment card; recovery: the enrollment stays intact when the dialog is dismissed.

## Emotional experience and pacing

- **Before:** dutiful attention - the season opens with requirements, not rewards.
- **During:** the careful satisfaction of assembling evidence and watching a checklist close.
- **After:** relief at a clean audit; resolve at a finding.
- **Peak and ending:** the peak is the premium or credit posting after an audit; the ending is the clean audit summary. Remove the feeling of bureaucratic fog: every requirement must resolve to one plain next action.

## Juice and feedback moments

- **Coverage meter fills** (level 2): the meter steps to the new value and the gap row closes; reduced motion: final value; sound: none.
- **Audit passes** (level 3): the audit card settles on "Passed" and a premium badge appears on the certification card; reduced motion: static result; sound: one warm tone, opt-in.
- **Premium posts** (level 2): the sale ticket shows the certified premium as its own line and the net settles; reduced motion: final ticket; sound: a soft chime, opt-in.
- **Credit settles** (level 2): the estimated credit becomes settled and NAV moves once; reduced motion: final numbers; sound: one neutral tick, opt-in.

## Open questions

- How much regulation text should a student ever see, and when should it be summarized versus quoted?
- Should the audit feel like a test or like a checkup with a helpful inspector?
- How do we teach a multi-year transition in a single-season game without making certification feel pointless?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A certification that cannot finish this season is shown as unreachable with days remaining, before any fee is paid.
- [ ] Every record entry shows whether it was filed by the player or automatically.
- [ ] The certified premium appears only on eligible lots with complete records, at every outlet.
- [ ] Cancelling an ecosystem enrollment states the clawback before confirmation.
- [ ] A stacking conflict is visible before applying to the second program.
- [ ] The season reconciliation ties fees, premiums, credits, payments and clawbacks to cash and NAV.
- [ ] No raw tool name, JSON or id appears on the certification or ecosystem desks; markets, programs and documents are pickers labelled by their names and dates.
- [ ] Every number (acres, days of transition, fee, premium, credits, clawback) is bounded, unit-labelled and marked estimate or settled; a missing value says "not published", never 0.
- [ ] The apply, verify and settle dialogs show the deal - fee, commitment, expected payment range, clawback risk - before confirm, and end in an in-dialog receipt (`action-dialog.tsx:695,883`).
- [ ] With the audit dialog open: axe is clean for serious/critical violations, the keyboard completes the flow, and 360 px has no horizontal overflow.
- [ ] A test names the unreachable case: a certification that cannot finish this season says so, with days remaining, before any fee is paid.

## Core dependencies (out of scope)

- Certification transition lengths, audit timing, premium eligibility and suspension are engine and catalog truth; the UI displays them.
- Ecosystem verification, measurement uncertainty, permanence clawback and expiry are engine rules.
- Program eligibility, stacking conflicts, FSA payment days and CRP rental are engine/Night settlement.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
