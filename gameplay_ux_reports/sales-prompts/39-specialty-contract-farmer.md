# Specialty contract programmes - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/39-specialty-contract-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported at the mechanics layer, not at the preparation layer. There is a `settle_specialty_contract` action (`action-catalog.ts:779-783`), a `sample_lot` action (`:915-919`), quality lines with protein, moisture and grade (`lot-quality.ts:94-155`), and a settlement preview that groups premiums and discounts generically (`settlement-preview.ts:64-99`, `:169`, `:199`, `:434`). What does not exist is the programme UX itself: no terms panel with specs, tolerance, isolation, cleanout hours, required documents or failed-lot price; no lot passport with four gate rows; no cleanout wizard; no read-only stamped identity. The "programs" surface in this build is certification and conservation (`programs-desk.tsx:31-33`, `:435`, `:459-465`), a different domain from specialty crop programmes.

## What the prompt asks for

- Make programme terms readable: premium, specs, off-type tolerance, isolation, cleanout, documents and delivery window.
- Show every gate as a checklist row with a plain "why" and a one-click fix.
- Teach that identity is stamped on the lot and cannot be relabelled.
- Make a failed lot a real downgrade (commodity less capped discount), never a silent no-op.
- Reward preparation and show the earned premium line by line.
- Provide a programme board, detail, lot passport, cleanout wizard, settlement preview and ticket.
- Preview gates, capped premium, clamped discount and both nets before delivery.
- Keep the settlement ticket and journal reconciled to the preview; refusal stays on the passport.
- Give AI mode a filter showing document filing, sampling and gate results.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Specialty contract settlement action | partial | partial | no | `action-catalog.ts:779-783`; labelled `settlement-preview.ts:434` |
| Programme board with premium, deadline, documents | no | no | no | `programs-desk.tsx:31-33` covers certification/conservation, not specialty crops |
| Terms table with specs, tolerance, isolation, cleanout | no | no | no | No terms view; quality lines only `lot-quality.ts:94-155` |
| Lot passport with four gate rows | no | no | no | No passport component; lot quality is a definition list |
| Document filing and evidence | no | no | no | `program-application-wizard.tsx:53`, `:109` is a 3-step field/acreage wizard, not documents |
| Cleanout wizard with hours and evidence | no | no | no | No cleanout work-order surface |
| Sample / off-type result | partial | partial | no | `action-catalog.ts:915-919`; quality factors `lot-quality.ts:125-155` |
| Stamped, read-only lot identity | no | no | no | No identity panel; lot fields are read from records |
| Premium and discount preview | partial | partial | no | Generic premium/discount grouping `settlement-preview.ts:64-99`, `:199` |
| Ceiling and clamp notes | no | no | no | No ceiling/clamp field in the preview; discounts print as plain amounts |
| Commodity comparison before delivery | no | no | no | No side-by-side nets |
| In-dialog settlement ticket | partial | partial | no | Generic receipt `action-dialog.tsx:969-1129` |
| AI gate-result filter | no | no | partial | Decision trace `decision-trace-panel.tsx:326-335`; raw tool `:332`; no gate payload |

## Gaps

- The programmes surface is the wrong domain. `programs-desk.tsx:31-33`, `:435`, `:459-465` reads certification and conservation programs and audits, not specialty crop contracts with crop specs.
- There is no terms table. The only published qualities are lot facts (`lot-quality.ts:94-155`) — moisture, protein, test weight, grade — with no programme premium ceiling, tolerance, isolation distance, cleanout hours or failed-lot price.
- The application wizard is a field/acreage wizard (`program-application-wizard.tsx:21-29`, `:53`, `:109`), not a document-filing and evidence flow.
- No lot passport or gate checklist exists, so "documents / cleanout / isolation / off-type" cannot be shown with measured value, requirement and fix.
- No cleanout work-order or evidence log exists; unevidenced `0/0` cannot be distinguished from a pass.
- Ceiling and clamp behaviour are absent: `settlement-preview.ts` groups `premium` and `discount` generically (`:67`, `:71`, `:99`, `:169`) with no ceiling note.
- The commodity alternative is not shown beside the programme net, so the prompt's core comparison is unavailable.
- The AI trace humanizes tool names but leaks the raw tool (`decision-trace-panel.tsx:149`, `:332`) and carries no gate result.

## Proposed UX

- **Programme board** on the Market board: cards with crop icon, premium range, open/closed state, deadline countdown and `Eligible` / `Not yet` badge. Empty state: `No specialty programmes are open for your crops right now. Elevator and direct sales are always available.`
- **Programme detail**: a terms table — premium with ceiling, specs, tolerance, isolation metres, cleanout hours, required documents, delivery window and failed-lot price — plus a "What this buyer checks" explainer with glossary tooltips for identity-preserved, off-type and cleanout.
- **Lot passport**: lot identity header (crop, variety, quantity, unit, stamped programme) and four read-only gate rows, each with state icon + word (`Pass`, `Missing`, `At risk`), measured value, requirement and fix button. No control edits stamped identity.
- **Cleanout wizard**: machines, bins and hours per item with a running total against the requirement and an evidence log; unevidenced rows read `Missing`, never `Pass`.
- **Settlement preview**: premium capped at the published ceiling, discount clamped at its maximum with `capped at` note, both nets (programme and commodity) side by side, and any gate predicted to fail named in the same block. An unsampled spec carries `estimate` until the formal sample result lands.
- **In-dialog ticket**: programme, lot by crop/variety/quantity, premium, clamped discount and net, with the commodity comparison alongside, `Deliver another lot` / `Done`.
- **Refusals stay on the passport** with a plain reason and enabling action (`File document`, `Start cleanout`, `Choose another bin`, `Deliver anyway` with exact price).
- **Manual**: keep the specialty settlement and sampling forms; render the same gates and ticket from published data with no ids.
- **AI cockpit**: a programme filter listing documents filed, sample requested and gate result per delivery, with rejection reasons.

## Data and server needs

- Publish a typed programme view: id/name, crop, premium and ceiling, specs, tolerance, isolation requirement, cleanout requirement, document list, delivery window and failed-lot price.
- Publish a lot passport with stamped identity and four gate rows (measured value, requirement, state, enabling tool). Gate measures must be read-only on the wire.
- Publish document state and cleanout evidence per machine/bin with hours; publish sample results and lab turnaround.
- Publish the clamped discount and capped premium with a flag when a ceiling or cap applied, plus the commodity net for comparison.
- Redaction: programme terms are public, but lot identity and buyer-specific pricing are farm-private; keep them off shared leaderboards.

## Accessibility

- Keyboard path: Market board -> programme card -> detail -> document/cleanout actions -> deliver -> confirm, with a visible focus ring and focus trap in dialogs.
- Gate states use icon + text (`Pass`, `Missing`, `At risk`), never colour alone.
- Numbers use units and tabular figures; premiums and discounts are per bushel with a dollar total.
- The settlement comparison is a table with a text summary; jargon has a glossary entry.
- Reduced motion removes the ticket-stamp animation; day advance is instant.
- At 360 px the four gate rows stack with value, requirement and fix on their own lines; the comparison scrolls in its own table region with no page overflow.
- Axe reports no serious/critical violations with the preview open; each gate's accessible name states outcome and numbers, and `Deliver anyway` names its consequence.

## Player mental model and learnability

- **Prerequisites:** the student has harvested and sold once at the elevator and can read a lot passport.
- **Likely misconception:** a premium can be claimed by relabelling a lot. Identity is stamped; preparation earns the premium.
- **First success:** file one document, deliver a conforming lot and read the premium line on the ticket.
- **Teaching order:** programme card and terms, document gate, cleanout evidence, isolation, off-type sample, preview versus commodity.
- **Safe practice:** the first programme has one document; `Sell as commodity` is always one click away.

## Usability risks

- **Accepting 0/0 cleanout as evidenced** - prevention: unevidenced cleanout reads `Missing`, never `Pass`; recovery: `Start cleanout` opens the work order.
- **Delivering with a red gate** - prevention: the passport predicts which gates would fail; recovery: the downgraded ticket pays commodity less a discount and never shows programme premium.
- **Missing the premium ceiling** - prevention: premium is always shown capped; recovery: ticket notes when the cap applied.
- **Editing stamped identity** - prevention: identity is read-only with no edit control; recovery: the rule is learned by absence.
- **An unevidenced gate chip that looks disabled** - prevention: a missing gate shows reason and fix in the same row; recovery: the row keeps its value and enabling action after refusal.
- **The premium preview read as settled** - prevention: estimate tag until a formal sample exists; recovery: ticket shows the spec result that decided the final premium.

## Emotional experience and pacing

- **Before:** the pull of a premium opportunity.
- **During:** purposeful preparation with visible gate progress.
- **After:** pride on a premium ticket; an understandable lesson on a downgrade.
- **Peak and ending:** the settlement preview is the peak; the inbox ticket is the ending. Remove ambiguity - the deciding gate is always named.

## Juice and feedback moments

- **Gate row turns green** (level 2): icon flips to Pass with measured value; reduced motion: instant swap; sound: none.
- **Cleanout wizard** (level 1): bins fill the running total; reduced motion: progress text; sound: none.
- **Settlement preview** (level 1): programme and commodity columns align with the discount clamped and noted; reduced motion: table only; sound: none.
- **Settlement ticket** (level 3): ticket stamps into the inbox with final numbers; reduced motion: static; sound: ticket stamp, opt-in.

## Open questions

- Is one document the right first gate, or does starting with cleanout teach the work better?
- Do students compare programme versus commodity prices before delivering?
- Is a ceiling note motivating or demotivating after a lot is already conforming?

## Acceptance criteria

- [ ] A student can find a programme, file documents, prepare a lot and deliver without JSON or a tool name.
- [ ] Every gate shows measured value, requirement and fixing action before delivery.
- [ ] Delivery shows a settlement preview with premium, discount and net and requires confirmation.
- [ ] A downgraded lot pays commodity less a discount, shows the reason and never displays programme premium.
- [ ] Programme premium and commodity alternative are both visible before committing.
- [ ] Ticket and journal reconcile exactly to the preview.
- [ ] The lot passport identity is read-only; no control edits stamped identity.
- [ ] A failed delivery leaves the lot saleable elsewhere and explains the next action.
- [ ] No raw tool name, JSON, lot id or programme id appears; the programme is named and the lot is shown by crop, variety and quantity.
- [ ] Delivery quantity is bounded by contract remainder and lot quantity, unit-labelled and defaulted.
- [ ] Every gate measure is read-only and changes only through a named action.
- [ ] The preview names each gate's value against requirement, capped premium, clamped discount and both nets.
- [ ] The settlement ends on an in-dialog ticket that reconciles exactly to the preview.
- [ ] A test names the downgrade: an out-of-spec lot's ticket shows commodity less the clamped discount and never programme premium.

## Core dependencies (out of scope)

- Exact programme terms, premium ceilings, tolerances, isolation distance, cleanout hours and failed-lot pricing come from engine and catalog; the UI renders them as published values.
- A document-filing system with persisted document state, and lab turnaround/sampling precision, are engine work if they do not already exist.
- Multi-year contracts, buyer standing effects and programme-specific quality tests depend on the core contract model. A typed programme/passport read model must exist before these surfaces can be built; until then the UI says "not published" rather than decorating a term it cannot settle.
