# Certification premium - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/23-certification-premium-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Certification desk is a real surface: it lists each programme with status, premium, fee per acre, record count, audit chance and transition length, adds welfare and grass-fed cards and a guided application wizard, and the engine carries the full lifecycle from applying through transition, certification, suspension, revocation and reinstatement, with the premium printed on the elevator ticket. But the premium appears nowhere on the pre-sale quote, the audit has no in-dialog report or revocation warning, transitional product is not labelled on lots, and a revocation does not visibly close the premium channels.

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
| Certification card with status and next step | yes | yes | partial | Programmes table with status, premium, fee, records, audit chance and transition (`certification-desk.tsx:923-999`); summary chips (`:843-849`). |
| Apply with fee and transition length | yes | yes | partial | Guided application wizard (`certification-desk.tsx:875-885`); the engine charges the fee and opens a transition (`certifications.ts:856-895`). |
| Dossier with met/unmet items and fix links | partial | partial | no | Per-record audit fields are parsed (`program-plan.ts:460-555`), but there is no grouped dossier with a fix link per requirement. |
| Schedule the audit with a readiness score | partial | partial | no | Audit chance and due days are shown (`certification-desk.tsx:952-995`); there is no readiness score or bounded date picker. |
| Audit result as an in-dialog report | partial | partial | no | Results arrive as records and inbox entries; no report stage ranks findings by severity. |
| Premium on the sale quote | no | no | no | The premium resolves at settlement (`certifications.ts:1043-1222`) and prints on the elevator ticket (`elevator.ts:888-889`, `:997-1031`); the generic sale ladder has no certification line (`sale-estimate.ts:24-120`). |
| Premium removed after a failed audit | partial | partial | no | A failed audit removes the premium and suspends the claim (`certifications.ts:1039-1045`, `:1185-1191`); the desk shows the suspension but not the lost premium on the next sale. |
| Premium channels shown open or closed | no | no | no | There is no certified-channel section; the market desk lists generic buyer standing (`market-desk.tsx:990-1030`). |
| Transitional labelling on product | partial | partial | no | Transitional organic is an application option (`action-fields.ts:851`) and an alert (`observe-alerts.ts:1033`); lots carry no transitional label. |
| Revocation warning before audit | no | no | no | The audit dialog does not warn that failure may revoke before Confirm. |
| Reapply after revocation | partial | partial | no | Reinstatement exists in the engine (`certifications.ts:978-1020`); the desk has no revocation banner or reapply path. |
| Empty state | no | no | no | The table prints "No certification programs published for this session" (`certification-desk.tsx:923-927`), not a lesson. |

## Gaps

- The premium is a settlement-only fact. It is resolved in `resolveCertificationSale` (`certifications.ts:1043-1222`) and printed on the elevator ticket (`elevator.ts:997-1031`), but the pre-sale wizard and ladder (`sale-estimate.ts:24-120`) never show it, so the player cannot see the deal before committing.
- Certification and honey grade share an untyped `credentials` blob (`protocol.ts:1410`), so the desk reads it defensively and cannot build a typed premium chip (`certification-desk.tsx:114-125`).
- The audit is not a staged experience: no inspector checklist, no readiness meter, no "this may revoke" warning.
- A revocation has no banner, no affected-buyer list and no reapply button; the failure lives in records until the player finds it.
- Transitional status is not stamped on lots, so a transitional lot cannot be told from a certified one at the point of sale.
- The desk says "not published" for a missing date rather than "not scheduled" (`certification-desk.tsx:952-995`), which reads as no deadline rather than no booking.
- No certified-channel section exists on the Market board, so the "key to premium channels" idea is not visible.
- The AI cockpit shows tool calls (`decision-trace-panel.tsx:20-60`) but not the certified-versus-uncertified price difference the prompt asks for.

## Proposed UX

- **Certification card** in the Farm desk's Needs-you queue: programme, a status pill (Applying, Transitional, Certified, Suspended, Revoked), a numbered stage timeline, days remaining in transition, the premium at stake and one next-action button.
- **Dossier drawer**: requirements grouped as Practices, Records and Evidence, each with a met/unmet chip, a plain sentence and `Fix this` linking to the exact tool.
- **Audit dialog**: the inspector's checklist, a readiness score, the audit date bounded to the allowed window, the fee, and a written warning ("a failed audit revokes the certificate immediately") before Confirm.
- **Audit report** as the receipt stage in the dialog: pass / conditional / fail, findings ranked by severity with fix links, premium retained or lost, and `Reapply` when failed.
- **Sale preview certification line**: the active multiplier with the base price beside it, or "no premium - certificate revoked" naming the finding.
- **Certified-channel section** on the Market board, closed with the reason after revocation.
- **Lot label** `Transitional` wherever the lot appears, with the honest sale route beside it.
- Primary flow: card → dossier → schedule → audit → report → certified sale → renewal or reapply.

## Data and server needs

- Project the active certification premium for the selected lot and crop into `SaleableLotView` so preview and settlement share one value (`protocol.ts:1060`; `certifications.ts:277-338`).
- Replace the untyped `credentials` blob with a typed certification projection (`protocol.ts:1410`; `observe-views.ts:1081-1140`).
- Project the audit outcome and the revocation reason from the application record (`certifications.ts:82-116`, `:189-213`).
- Add the certified-channel list and which buyers require which programme.
- Stamp `transitional` on the lot at mint, not only in the application form (`action-fields.ts:851`).
- Expose the reinstatement fee and earliest reapply date (`certifications.ts:959-1020`).
- Persist audit reports as receipts the card can reopen.

## Accessibility

- Status uses text + icon + shape; timeline stages read as an ordered list.
- The dossier checklist is a real list, not a colour-coded grid.
- Premium amounts show as money and as a percentage with the base price beside them.
- Keyboard path: card → Apply/Schedule → dialog → Confirm, with focus returned to the card.
- Reduced motion disables the seal-stamp animation; the pill change and the text remain.
- At 360 px the card and dossier do not overflow, and apply/schedule controls are 44 px.
- The status pill's accessible name matches its visible text, and the timeline is announced as an ordered list.

## Player mental model and learnability

- **Prerequisites:** the student reads a sale quote, knows buyers can require standards, and understands a certificate has a status.
- **Likely misconception:** certification is a one-time badge that permanently raises the price. It can be suspended or revoked after a failed audit, and the premium disappears with it.
- **First success:** apply to a programme, work the dossier, schedule and pass an audit, then sell one lot on a certified channel with the premium line on the quote.
- **Teaching order:** what certification is → apply and pay → transitional labelling → readiness → pass or fail → premium on the quote → revocation and reapply.
- **Safe practice:** a lesson after the first grain sale, an audit dialog that states what will be inspected, and a practice dossier with unmet requirements and fix links.

## Usability risks

- **Selling a transitional lot as certified** - prevention: the transitional label sits on the lot and the sale form; recovery: `Sell as transitional` with its own honest label.
- **Booking an audit with unmet requirements** - prevention: the readiness score and unmet chips in the dossier; recovery: a fix link per requirement and a reschedule option.
- **Assuming the premium survives a failed audit** - prevention: the audit dialog warns before Confirm; recovery: a revocation banner, the affected-buyer list and a reapply path.
- **Trusting the premium estimate as guaranteed** - prevention: the estimate is labelled and separated from the multiplier applied at settlement; recovery: the sale preview shows the active multiplier or the reason it is withheld (`certifications.ts:1185-1191`).
- **A disabled Schedule button with no visible reason** - prevention: it states which requirements are unmet and the readiness score; recovery: each unmet chip has a fix link.
- **A missing date read as no deadline** - prevention: an unscheduled audit or unset renewal shows "not scheduled", never today's date; recovery: the card's next action offers to book it.

## Emotional experience and pacing

- **Before:** aspiration with a little wariness about the paperwork.
- **During:** focus while assembling the dossier; tension at the audit.
- **After:** pride when the seal is granted; honest disappointment on failure with a clear reapply path.
- **Peak and ending:** the audit result is the peak; the first certified sale quote with the premium line is the ending. Remove opaque rejection: every finding points to a fixable requirement.

## Juice and feedback moments

- **Seal stamp on a pass** (level 3): the seal stamps onto the card and the pill flips to Certified; reduced motion: pill change with text; sound: a stamp thump, opt-in.
- **Premium chip on a sale preview** (level 1): the certification line and multiplier appear beside the base price; reduced motion: same; sound: none.
- **Audit readiness meter** (level 1): the meter moves as requirements are met; reduced motion: numeric readiness; sound: none.
- **Revocation** (level 2): the seal greys out with the finding that caused it, not a red alarm; reduced motion: static state; sound: none.

## Open questions

- Should the first audit be passable from the dossier alone, or does it need one deliberate near miss to teach revocation?
- Do students distinguish transitional from certified without a comparison example?
- Is the premium better taught as a percentage or as dollars on a typical load?

## Acceptance criteria

- [ ] A player can apply, progress through transition, pass an audit and sell certified without reading a tool name or JSON.
- [ ] The premium appears on a sale quote only while the certificate is active.
- [ ] A failed audit visibly revokes the certificate and removes the premium from the next sale.
- [ ] Premium channels are shown as closed after revocation, not merely relabelled.
- [ ] Transitional product is labelled clearly and cannot be sold as fully certified.
- [ ] The audit dialog warns that failure may revoke before the player confirms.
- [ ] Every finding in the audit report points to a fixable requirement.
- [ ] The result appears in the journal and inbox and links back to the certification card.
- [ ] The premium multiplier on a quote is the one active at settlement; a revoked certificate shows "no premium" with the finding that caused it.
- [ ] The audit dialog shows the fee, window, readiness score and revocation warning before Confirm, and ends in a report receipt with fixable findings.
- [ ] Every date and money field is bounded, formatted and labelled; a missing date reads "not scheduled", never today.
- [ ] At 360 px the card and dossier do not overflow, targets are 44 px, and axe is clean with the audit dialog open.
- [ ] A test names that a failed audit removes the premium from the next sale preview.

## Core dependencies (out of scope)

- Audit scoring, transition periods, renewal timing and premium percentages are engine and catalog calibration (`certifications.ts`).
- Which channels require which certification is catalog truth.
- Compliance evidence requirements come from the compliance system; the UI presents the checklist.
- Certification premium is applied in sale settlement (`certifications.ts:1043-1222`); exposing it in the quote needs a projection, not a new rule.
