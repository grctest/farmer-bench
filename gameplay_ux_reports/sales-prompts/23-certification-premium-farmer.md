# Certification premium - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/23-certification-premium-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Certification desk is a real surface: it lists each programme with status, premium, fee per acre, record count, audit chance and transition length; it adds welfare and grass-fed cards, a guided application wizard, a searchable record hub, related deadlines and quick actions. The engine carries the lifecycle from applying through transition, certification, suspension, revocation and reinstatement, and the premium is applied at settlement on grain, specialty and livestock sales. But the premium appears nowhere on the pre-sale quote, the audit is a seeded event that cannot be scheduled, there is no in-dialog audit report or revocation warning, transitional product is not labelled on lots, and a revocation does not visibly close anything.

## What the prompt asks for

- Certification as a story with stages: apply, transition, audit, certified, and revoked on failure.
- The premium shown on real sale quotes, and removed honestly after a failed audit.
- Certification taught as both a price multiplier and a key to premium channels.
- The transitional period made understandable: what may and may not be called certified.
- A fair, legible audit: what the inspector checks, what can be fixed first, what happens after a failure.
- Guided Farm: a Certification card in the farm state column, an inspector event card, a premium chip on sale previews, a certified-channel section on the Market board.
- Manual: application and dossier panel, audit readout, certification field on the sale form.
- AI cockpit: application, compliance fixes, audit decisions, and the certified-versus-uncertified price difference.
- Failure states: failed audit, revoked certificate with premium channels closed, transitional lot sold honestly, failure visible until reapplication succeeds.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, trays and desks), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Certification card with status and next step | yes | yes | partial | The programmes table shows status, premium, fee, records, audit chance and transition (`certification-desk.tsx:921-1001`), with summary chips (`:841-849`); the record hub adds deadlines and quick actions (`:1017-1180`). |
| Apply with fee and transition length | partial | partial | partial | The guided wizard picks a programme, acres and a review (`program-application-wizard.tsx:89-236`); the fee is only in the programmes table (`certification-desk.tsx:967-975`) and the engine charges it (`certification.ts:154-245`). |
| Dossier with met/unmet items and fix links | partial | partial | no | Per-record audit fields are parsed (`program-plan.ts:462-552`), and records have a detail pane (`certification-desk.tsx:1017-1081`), but there is no grouped dossier or fix link per requirement. |
| Schedule the audit with a readiness score | no | no | no | The engine states audits are seeded by the run seed and cannot be booked or scheduled (`certification.ts:88`, `:399`); the desk only shows audit chance (`certification-desk.tsx:983-985`). |
| Audit result as an in-dialog report | partial | partial | no | Results arrive as records and inbox entries; there is no report stage that ranks findings by severity (`certification-desk.tsx:1017-1081`). |
| Premium on the sale quote | no | no | no | The premium resolves at settlement (`certifications.ts:1039-1218`) but `SaleableLotView` has no certification field (`protocol.ts:1164-1196`) and the sale ladder has no certification line (`sale-estimate.ts:36-144`). |
| Premium removed after a failed audit | partial | partial | no | A failed audit withholds the premium and suspends the claim (`certifications.ts:1181-1218`); the desk shows the suspension as record status, not the lost premium on the next sale. |
| Premium channels shown open or closed | no | no | no | There is no certified-channel section; the Market board lists generic buyer standing (`market-depth.tsx:523-660`). |
| Transitional labelling on product | partial | partial | no | Transitional organic is an application option (`action-fields.ts:887`) and an alert (`observe-alerts.ts:1047`); lots carry no transitional label (no frontend match for "transitional" outside the option). |
| Revocation warning before audit | no | no | no | No audit dialog exists, so nothing warns that failure may revoke. |
| Reapply after revocation | partial | partial | no | Reinstatement exists in the engine (`certifications.ts:974-1020`); the desk has no revocation banner or reapply path. |
| Empty state | no | no | no | The table prints "No certification programs published for this session" (`certification-desk.tsx:924-927`), which is not a lesson. |

## Gaps

- **The premium is a settlement-only fact.** It is applied by `resolveCertificationSale` (`certifications.ts:1039-1218`) across sale paths, but the pre-sale wizard and ladder never show it (`sale-estimate.ts:36-144`), so the player cannot see the deal before committing.
- **Certification and honey grade share an untyped `credentials` blob** (`protocol.ts:1519`), so the desk reads it defensively and cannot build a typed premium chip (`certification-desk.tsx:116-159`).
- **The audit is not a staged experience.** There is no inspector checklist, no readiness meter and no "this may revoke" warning. Scheduling is not merely missing UI: the engine refuses to book audits (`certification.ts:88`, `:399`), so the prompt's action needs core work or a rewrite.
- **A revocation has no banner, no affected-buyer list and no reapply button.** The failure lives in records until the player finds it (`certification-desk.tsx:1017-1081`).
- **Transitional status is not stamped on lots**, so a transitional lot cannot be told from a certified one at the point of sale.
- **The programmes table says "not published" for missing values rather than "not scheduled"** (`certification-desk.tsx:967-993`), which reads as no deadline rather than no booking.
- **No certified-channel section exists on the Market board**, so "a key to premium channels" is not visible.
- **The AI cockpit shows tool calls but not the certified-versus-uncertified price difference.** The decision trace lists humanized tool names and rejection codes (`decision-trace-panel.tsx:326-345`) with no argument or price values.
- **The premium line on a receipt is a bare percentage.** `certificationPremiumPct` renders as "Certification premium: 5%" with no base price or dollars (`settlement-preview.ts:88-127`); for livestock sales it can fall past the 20-key detail cap (`manager.ts:337-351`).
- **A withheld premium arrives as a technical string with application ids.** `premiumWithheldReason` is built with bracketed id lists (`certifications.ts:1187`), and the outcome offers `log_certification_record` as a raw next-step tool (`:1600`).
- **The application wizard is a dead end when no action matches.** `canNext` is always true on Review (`program-application-wizard.tsx:75-80`) but `onConfirm` is only passed when an action exists (`:102`), leaving no Confirm button and only a one-line note (`:228-232`).
- **The fee is printed as cents with a currency symbol, not money.** `1200¢` instead of `$12.00/acre` (`certification-desk.tsx:972-975`).
- **The audit chance is an unexplained percentage.** "20% audit" (`certification-desk.tsx:983-985`) reads like a price or a progress bar, not a risk.
- **The CONFIRM_REQUIRED path for an unreachable multi-year transition is not taught.** The engine documents it in the tool description (`certification.ts:88`) but the wizard does not surface it.

## Proposed UX

- **Certification card** in the Farm desk's Needs-you queue: programme, a status pill (Applying, Transitional, Certified, Suspended, Revoked), a numbered stage timeline, days remaining in transition, the premium at stake and one next-action button.
- **Dossier drawer**: requirements grouped as Practices, Records and Evidence, each with a met/unmet chip, a plain sentence and `Fix this` linking to the exact tool.
- **Audit report** as the receipt stage in the dialog: pass / conditional / fail, findings ranked by severity with fix links, premium retained or lost, and `Reapply` when failed. Because audits are seeded, the report opens when the audit result arrives rather than from a Schedule button.
- **Pre-audit card**: the seeded audit window, the checklist the inspector will read, a readiness score and a written revocation warning.
- **Sale preview certification line**: the active multiplier with the base price beside it, or "no premium - certificate revoked" naming the finding.
- **Certified-channel section** on the Market board, closed with the reason after revocation.
- **Lot label** `Transitional` wherever the lot appears, with the honest sale route beside it.
- Primary flow: card → dossier → audit report → certified sale → renewal or reapply.

## Data and server needs

- Project the active certification premium for the selected lot and crop into `SaleableLotView` so preview and settlement share one value (`protocol.ts:1164-1196`; `certifications.ts:275-338`).
- Replace the untyped `credentials` blob with a typed certification projection (`protocol.ts:1519`; `observe-views.ts:1706-1745`).
- Project the audit outcome, revocation reason and suspension window from the application record (`certifications.ts:158-170`, `:928-947`).
- Add the certified-channel list and which buyers require which programme.
- Stamp `transitional` on the lot at mint, not only in the application form (`action-fields.ts:887`).
- Expose the reinstatement fee and earliest reapply date (`certifications.ts:959-1020`).
- Persist audit reports as receipts the card can reopen; the receipt board is elevator-only today (`protocol.ts:1457-1474`).
- Decide whether audits become schedulable; the engine currently refuses (`certification.ts:88`, `:399`).

## Accessibility

- Status uses text + icon + shape; timeline stages read as an ordered list.
- The dossier checklist is a real list, not a colour-coded grid.
- Premium amounts show as money and as a percentage with the base price beside them.
- Keyboard path: card → Apply → dialog → Confirm. Escape opens the discard prompt and the first field is focused on the Details step, but the dialog implements no focus trap or focus return (`action-dialog.tsx:262-285`, `:307-316`), so the prompt's requirement is unmet.
- Reduced motion disables the seal-stamp animation; the pill change and the text remain (`global.css:216-224`).
- At 360 px the card and dossier do not overflow, and apply controls are 44 px - shared buttons are 24-36 px today (`button.tsx:23-30`).
- The status pill's accessible name matches its visible text, and the timeline is announced as an ordered list.

## Player mental model and learnability

- **Prerequisites:** the student reads a sale quote, knows buyers can require standards, and understands a certificate has a status.
- **Likely misconception:** certification is a one-time badge that permanently raises the price. It can be suspended or revoked after a failed audit, and the premium disappears with it.
- **First success:** apply to a programme, work the dossier, receive an audit result, then sell one lot with the premium line on the quote.
- **Teaching order:** what certification is → apply and pay → transitional labelling → readiness → pass or fail → premium on the quote → revocation and reapply.
- **Safe practice:** a lesson after the first grain sale, a report that states what was inspected, and a practice dossier with unmet requirements and fix links.

## Usability risks

- **Selling a transitional lot as certified** - prevention: the transitional label sits on the lot and the sale form; recovery: `Sell as transitional` with its own honest label.
- **Booking an audit with unmet requirements** - prevention: the readiness score and unmet chips in the dossier; recovery: a fix link per requirement. Scheduling itself is unavailable today.
- **Assuming the premium survives a failed audit** - prevention: the report warns before the next sale; recovery: a revocation banner, the affected-buyer list and a reapply path.
- **Trusting the premium estimate as guaranteed** - prevention: the estimate is labelled and separated from the multiplier applied at settlement; recovery: the sale preview shows the active multiplier or the reason it is withheld (`certifications.ts:1187`).
- **A disabled Confirm with no visible reason** - prevention: it states which requirements are unmet and the readiness score; recovery: each unmet chip has a fix link. The wizard's action-less review currently has no Confirm at all (`program-application-wizard.tsx:102`).
- **A missing date read as no deadline** - prevention: an unscheduled audit or unset renewal shows "not scheduled", never today's date; recovery: the card's next action offers the real path.

## Emotional experience and pacing

- **Before:** aspiration with a little wariness about the paperwork.
- **During:** focus while assembling the dossier; tension when the seeded audit lands.
- **After:** pride when the seal is granted; honest disappointment on failure with a clear reapply path.
- **Peak and ending:** the audit result is the peak; the first certified sale quote with the premium line is the ending. Remove opaque rejection: every finding points to a fixable requirement.

## Juice and feedback moments

- **Seal stamp on a pass** (level 3): the seal stamps onto the card and the status pill flips to Certified; reduced motion: pill change with text; sound: a stamp thump, opt-in. `fb-stamp` already exists (`global.css:175-177`).
- **Premium chip on sale preview** (level 1): the certification line and multiplier appear beside the base price; reduced motion: same; sound: none.
- **Audit readiness meter** (level 1): the meter moves as requirements are met; reduced motion: numeric readiness; sound: none.
- **Revocation** (level 2): the seal greys out with the finding that caused it, not a red alarm; reduced motion: static state; sound: none. Current cues are only success/failure/milestone/click (`sfx.ts:4`).

## Open questions

- Should the first audit be passable from the dossier alone, or does it need one deliberate near miss to teach revocation?
- Do students distinguish "transitional" from "certified" without a comparison example?
- Is the premium better taught as a percentage or as dollars on a typical load?

## Acceptance criteria

- [ ] A player can apply, progress through transition, receive an audit result and sell certified without reading a tool name or JSON.
- [ ] The premium appears on a sale quote only while the certificate is active.
- [ ] A failed audit visibly revokes the certificate and removes the premium from the next sale.
- [ ] Premium channels are shown as closed after revocation, not merely relabelled.
- [ ] Transitional product is labelled clearly and cannot be sold as fully certified.
- [ ] The audit report warns that failure may revoke before the player commits to another sale.
- [ ] Every finding in the audit report points to a fixable requirement.
- [ ] The result appears in the journal and inbox and links back to the certification card.
- [ ] The premium multiplier on a quote is the one active at settlement; a revoked certificate shows "no premium" with the finding that caused it.
- [ ] The audit report shows the fee, window, readiness score and revocation warning, and ends in a report receipt with fixable findings.
- [ ] Every date and money field is bounded, formatted and labelled; a missing date reads "not scheduled", never today.
- [ ] At 360 px the certification card and dossier have no horizontal overflow, targets are 44 px, and axe is clean with the audit dialog open.
- [ ] A test names that a failed audit removes the premium from the next sale preview.

## Core dependencies (out of scope)

- Audit scoring, transition periods, renewal timing and the premium percentages are engine and catalog calibration (`certifications.ts`).
- Which channels require which certification is catalog truth.
- Compliance evidence requirements come from the compliance system; the UI presents the checklist.
- Certification premium is applied in sale settlement (`certifications.ts:1039-1218`); exposing it in the quote needs a projection, not a new rule.
- Scheduling an audit would need a new engine action: audits are seeded and explicitly not bookable (`certification.ts:88`, `:399`).
