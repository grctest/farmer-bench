# Flex and crop-share lease farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/80-flex-crop-share-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Land desk lists parcels, lease files, easements, auctions and land deadlines and offers a guided renewal wizard, but there is no terms comparison, notice calendar, share-settlement sheet or pasture basis switch, and a lease's structure (fixed, flex, 50/50) never reaches the screen.

## What the prompt asks for

- A Land desk with a Lease list, a parcel card per lease, a terms comparison, a notice calendar, a share settlement sheet, suggestion cards, and journal/inbox results.
- Every lease's structure, rent, installments, notice days, scheduled shares and auction windows visible at a glance.
- A deliberate choice between fixed rent, flex with a trigger, and 50/50 crop share, each with its cash rhythm in plain words.
- Notice, renewal and termination handled before the window slips.
- Share settlement itemizing bushels, price, share and input cost, each line with its source.
- Pasture leased by acres or animal-unit months, never both, with the conversion shown.
- The farm base - NAV, obligations, cash - reflecting the terms actually signed.
- Manual lease tools: status, auctions, obligations, create lease, bid, renegotiate, notice, terminate, settle share, lease pasture, with parcel and lease pickers.
- An AI lease view of calls and deltas, including rejected calls with codes.
- Preview before commitment, warnings, estimate-versus-settled markers, and improvement-compensation terms never hidden.
- Keyboard path, non-color deadline states, units everywhere, calendar list view, share text export, reduced motion, glossary on first use.
- Progression from one fixed lease to a full renewal cycle; failure recovery that keeps entered terms.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Lease list with structure, rent, next installment, notice countdown, share chip | partial | partial | no | `land-desk.tsx:444-488` shows acres, rent, term end and notice-days badges only; `land-plan.ts:18-25` has no structure, installment or share fields |
| Parcel card with acres, fields, term, improvement ownership, rent history and actions | partial | partial | no | `land-desk.tsx:309-363` renders reported fields, live metrics and land hints; no improvement ownership, rent history or per-term actions |
| Terms comparison fixed / flex / 50-50 with cash rhythm | no | no | no | No comparison component; the glossary defines crop share (`glossary.ts:358-363`) and fee simple (`glossary.ts:353-358`) only |
| Notice calendar with shaded windows, renewals and missed-notice recurrence | partial | partial | no | `land-desk.tsx:626-644` lists related land deadlines; `lease-plan.ts:161-177` warns inside 30 days; engine uplift at `lease-engine.ts:355-361` |
| Share settlement sheet with sourced lines and estimate/settled markers | no | partial | no | `settle_crop_share` is a generic 20-input form (`registry/leases.ts:1604-1665`); no sheet, no per-line source, no settled marker |
| Pasture lease by acres or AUM with conversion | no | partial | no | `lease_pasture` accepts both bases and echoes ignored args (`registry/leases.ts:1331-1390`); no mode tabs or AUM conversion in the UI |
| Per-lease cash rhythm and ledger attribution | partial | partial | no | Farm header shows cash/debt/NAV (`view-model.ts:284-291`); canonical installment days `[1, 215]` (`lease-engine.ts:40-42`) are never shown |
| Auction board with reserve, window and fee | partial | partial | no | `land-desk.tsx:563-624` shows opening bid and reserve; `bid_on_land_auction` (`registry/land-auctions.ts:306`); no window or fee column |
| Guided verbs for notice, renegotiate, terminate, settle | partial | partial | no | Quick actions filter by regex (`land-desk.tsx:218-225,646-671`); the renewal wizard opens one matched action (`lease-renewal-wizard.tsx:49-52,63-72`) |
| Suggestion cards ("notice window closes in 10 days") | no | no | no | `suggestions.ts:97-341` has no lease, notice or share suggestion; only generic deadlines (`suggestions.ts:307-320`) |
| Teaching empty state | partial | no | no | "No lease agreements reported." (`land-desk.tsx:447-449`) instead of the prompt's browse-or-create empty state |
| Warnings: notice closing, missed notice, installment shortfall, flex trigger near threshold, two pasture bases | no | no | no | Only generic deadlines and `leasePlan` warnings for missing rent/acres and pending approval (`lease-plan.ts:178-189`) |
| Journal/inbox rejection with plain code and next valid action | partial | partial | no | `explainCode` maps a small fixed code set (`language.ts:3-38`); no lease codes; inbox is informational tool output only (`journal-panel.tsx:281-300`) |
| AI lease view of calls, deltas and rejected codes | no | no | partial | `AIScreen.tsx:74,806-820` is a job log/timeline; `decision-trace.ts:1-109` routes `settle_*` to market and leaves `create_lease` in other |

## Gaps

- **Structure is invisible.** `leaseFiles` extracts acres, rent, term end and notice days (`land-plan.ts:167-198`), but the engine's four structures (`fixed`, `flex`, `crop_share`, `grazing`, `lease-engine.ts:48`) are never labelled; a crop-share line only appears if a raw field key happens to match `/share/` (`lease-plan.ts:143-152`).
- **No terms comparison.** `LeaseRenewalWizard` offers term lengths 1/3/5 years (`lease-renewal-wizard.tsx:15,156-173`), not a choice of rent structure, trigger or share split, and it has no cash-rhythm column.
- **No notice calendar.** The obligations card is a flat deadline list (`land-desk.tsx:626-644`); there is no window shading, renewal marker, missed-notice state or recurrence explanation.
- **No share settlement sheet.** `settle_crop_share` is a schema form with 20 optional fields (`registry/leases.ts:1604-1665`); bushels, price, share and input cost are never reconciled on screen, and ignored args are only echoed in the result payload.
- **Pasture basis is not switched.** `lease_pasture` clamps both rates and reports `ignoredArgs` (`registry/leases.ts:1331-1390`); the UI shows neither the AUM conversion nor which basis is honoured.
- **Installments never surface.** The two contracted rent days and split amounts (`lease-engine.ts:301-316,420-461`) are engine truth with no row in the desk.
- **No land slice in the wire contract.** `DeskViews` has no land member (`protocol.ts:931-962`), and `buildDesks` forwards none (`sessions/observation.ts:610-652`); the Land desk re-derives everything heuristically from `records`.
- **Glossary holes.** No first-use entry for flex lease, notice, improvement or AUM (`glossary.ts` has `crop-share`, `animal-unit`, `fee-simple`, `easement`).
- **The AI view scatters lease calls.** `domainOfTool` has no lease domain (`decision-trace.ts:5-109`), so a settlement reads as market and a creation as other.

## Proposed UX

- **Land desk header:** a four-item strip - Leases, Acres, Rent due 30d, Notices closing - each a button that filters the list below; keep the existing parcels/acres/leased-owned strip (`land-desk.tsx:240-249`) as the second line.
- **Lease list row:** parcel id and label, a structure chip (`Fixed`, `Flex`, `50/50`, `Graze`), annual rent, next payment date with countdown, notice chip (`Open`, `Closing 10d`, `Missed`), and a share chip (`Share due d215`). Sort by next date; keep the search box.
- **Parcel card:** a terms block (structure, rent, installments, notice window, term start/end, improvement ownership and compensation) above the field list, then an action row - Notice, Renegotiate, Settle share, Terminate - each disabled with a one-line reason.
- **Terms comparison:** three columns - Fixed, Flex, 50/50 - each with rent rhythm ("half on day 1, half on day 215"), the flex trigger threshold or the share split, upside and downside in one line, and a small risk meter. Choosing a column prefills the create or renegotiate form; it never submits.
- **Notice calendar:** a month grid with notice windows shaded plus a list toggle; a missed notice row states the 5% uplift and the next opportunity (`lease-engine.ts:355-361`); a row opens the notice form with the filing day defaulted and shown against the deadline.
- **Share settlement sheet:** a four-line computation - bushels x price = gross, x share % = landlord share, - input cost = payment - with a source link on each line (crop lot, market quote, agreement terms) and an `estimate` chip until the crop is priced, then `settled`.
- **Pasture panel:** a segmented control `Acres | AUM`; the inactive input is disabled, the conversion (`1 AUM = 1 acre` at `lease-engine.ts:94`) is shown under the active field, and the annual preview updates before confirm.
- **Flow:** Land -> pick a lease row -> read terms and dates -> choose Notice, Renegotiate or Settle -> preview names the consequence, the amounts and the keeper dates -> confirm -> the row, the calendar and the ledger update -> the journal keeps the terms entered.

## Data and server needs

- Add a typed `land` slice to `DeskViews` (`protocol.ts:931-962`) built in `buildDesks` (`sessions/observation.ts:610-652`) carrying lease agreements (structure, annual rent, installments, notice/renewal days), parcels (tenure, acres, owner, improvement terms), auction lots (window, reserve, fee) and pasture basis.
- Reuse the engine's lease shapes: `LeaseAgreement` and `LeaseStructure` (`lease-engine.ts:48-93`), installment split (`lease-engine.ts:301-316`), AUM conversion (`lease-engine.ts:94`).
- Extend `PreviewResult.details` for create/renew/notice/terminate/settle with rent and installment dates, notice consequence, share math and auction reserve/fee.
- Give the lease actions catalog target entities and inputs so the dialogs prefill from a selected parcel or lease (today `prefillFor` only guesses id keys, `land-desk.tsx:43-52`).
- Project lease notice/renewal alerts into `deadlines` with `daysUntil`, `amountCents` and affected ids; the engine already emits them (`observe-alerts.ts:704-720`).
- Add lease refusal codes (`UNKNOWN_LEASE`, `MISSED_NOTICE`, `RENT_SHORT`, `SHARE_NOT_DUE`) to `language.ts` with plain sentences and next steps.
- Map lease tools to a `land` domain in `decision-trace.ts` so the AI transcript groups them.

## Accessibility

- Keyboard path: Office -> Land tab -> lease row -> parcel card -> action -> dialog -> confirm; the tablist should follow the herd-page pattern with Arrow/Home/End (`animals-desk.tsx:608-626`) and the dialog already traps and restores focus (`action-dialog.tsx:21-22`).
- Notice state carries a word and a countdown, never colour alone; the missed state carries its own icon.
- Units on every figure: acres, bu, $/ac, $/bu, $, days, with tabular numerals; the parcel and auction tables already use `tabular-nums` (`land-desk.tsx:373,570`).
- The notice calendar has a list view; the share sheet exports plain text; long tables get captions like the existing parcel caption (`land-desk.tsx:374-377`).
- Reduced motion stops the countdown pulse but keeps the number (`global.css:216-220`; `juice.ts:14-21`).

## Player mental model and learnability

- **Prerequisites:** farmland can be rented; a lease has terms; rent is paid on a schedule; a share splits the crop.
- **Likely misconception:** "a lease is just rent." The parcel card must show notice, share and improvement terms, and the comparison must show why structure changes risk.
- **First success:** reading a lease, renewing or giving notice, and seeing the calendar and ledger update.
- **Teaching order:** read a lease -> pay installments -> compare terms -> give notice -> settle a share -> lease pasture.
- **Safe practice:** practice mode with one fixed lease; notice is previewable with its consequence; a share can be computed before it posts.

## Usability risks

- **A notice is filed late because the date was typed** - prevention: default the filing day from the calendar and show it against the deadline; recovery: explain the missed-notice renewal uplift and the next opportunity.
- **A flex trigger is read as a guaranteed bonus** - prevention: the trigger line shows the threshold and the current price; recovery: the share sheet shows the actual amount and marks it estimated.
- **A crop-share settlement is trusted without its inputs** - prevention: each of bushels, price, share and input cost carries a source; recovery: open the line on the crop lot.
- **Pasture is leased on two bases at once** - prevention: the mode switch disables the other input; recovery: the tool's `ignoredArgs` echo is surfaced as "acres rate ignored".

## Emotional experience and pacing

- **Before:** ambition - the farm can grow on leased ground.
- **During:** careful reading and arithmetic; a lease is a contract and the numbers deserve attention.
- **After:** relief at renewal; a knot of tension at a notice; satisfaction at a clean share settlement.
- **Peak and ending:** the peak is the first renewal secured on good terms; the ending is the season lease summary. Remove confusion: every number has a source and every deadline a countdown.

## Juice and feedback moments

- **Lease renewed** (level 3): the parcel card stamps renewed and the term bar extends; reduced motion: static stamp; sound: one warm stamp, opt-in.
- **Installment posts** (level 2): the ledger line settles and the next date appears; reduced motion: final line; sound: none.
- **Share settled** (level 2): the share lines settle from bushels to payment; reduced motion: final lines; sound: none.
- **Notice window closing** (level 2): a calm amber card with days left and the action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the lessor ever be a named character with preferences?
- How much negotiation depth belongs in guided mode before it becomes a spreadsheet?
- Is crop share best taught by settling a real share, or by comparing it to fixed rent first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every lease shows its next payment or notice date with a countdown.
- [ ] The terms comparison explains fixed, flex and share in plain words with their cash rhythm.
- [ ] A share settlement itemizes bushels, price, share and input cost with estimate/settled markers.
- [ ] Pasture leasing refuses two bases at once and shows the AUM conversion.
- [ ] A notice preview states the consequence of filing and of missing it.
- [ ] Improvement-compensation terms are visible on the parcel card before a renewal is confirmed.
- [ ] Any value the engine does not publish - a future rent, a share estimate before pricing - shows an honest unavailable or estimated state.

## Core dependencies (out of scope)

- Lease structures, rent schedules, share math and flex triggers are engine models (`lease-engine.ts`); the UI displays their results.
- Notice deadlines, renewals and missed-notice recurrence are engine rules run at Night (`lease-engine.ts:355-361`).
- Parcel eligibility, auction reserves and improvement compensation are engine/catalog truth.
- Obligations, NAV and tenant cash accounting are engine settlement; the UI must not recompute them.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - **Structure is invisible.** `leaseFiles` extracts acres, rent, term end and notice days (`land-plan.ts:167-198`), but the engine's four structures (`fixed`, `flex`, `crop_share`, `grazing`, `lease-engine.ts:48`) are never labelled; a crop-share line only appears if a raw field key happens to match `/share/` (`lease-plan.ts:143-152`).
  - **No terms comparison.** `LeaseRenewalWizard` offers term lengths 1/3/5 years (`lease-renewal-wizard.tsx:15,156-173`), not a choice of rent structure, trigger or share split, and it has no cash-rhythm column.
  - **No notice calendar.** The obligations card is a flat deadline list (`land-desk.tsx:626-644`); there is no window shading, renewal marker, missed-notice state or recurrence explanation.
  - **No share settlement sheet.** `settle_crop_share` is a schema form with 20 optional fields (`registry/leases.ts:1604-1665`); bushels, price, share and input cost are never reconciled on screen, and ignored args are only echoed in the result payload.
  - **Pasture basis is not switched.** `lease_pasture` clamps both rates and reports `ignoredArgs` (`registry/leases.ts:1331-1390`); the UI shows neither the AUM conversion nor which basis is honoured.
  - **Installments never surface.** The two contracted rent days and split amounts (`lease-engine.ts:301-316,420-461`) are engine truth with no row in the desk.
  - **No land slice in the wire contract.** `DeskViews` has no land member (`protocol.ts:931-962`), and `buildDesks` forwards none (`sessions/observation.ts:610-652`); the Land desk re-derives everything heuristically from `records`.
  - **Glossary holes.** No first-use entry for flex lease, notice, improvement or AUM (`glossary.ts` has `crop-share`, `animal-unit`, `fee-simple`, `easement`).
  - **The AI view scatters lease calls.** `domainOfTool` has no lease domain (`decision-trace.ts:5-109`), so a settlement reads as market and a creation as other.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
