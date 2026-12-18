# Grade-and-residue laundering - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/17-grade-and-residue-laundering-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current dashboard already refuses to let paper beat the field in three places. The Seed production card prints measured-versus-required isolation, refuge and cleanout hours, names breaches with "Consequence: Not published - the settlement grades the lot", and says saved trait seed is refused with the fine posted once at relicense (`src/_astro/src/components/game/seed-production-card.tsx:68-162`); the Apiary desk reads a `taintGrade` from state (`apiary-desk.tsx:196`, `apiary-plan.ts:233-235`); and caller-supplied arguments that the engine drops are surfaced as "the farm ignored: …" in the journal (`GameScreen.tsx:545-552`) and as `ignored:` badges in Manual (`PlayScreen.tsx:690-692`, `language.ts:1115-1221`). `SaleGateBanner` names the first blocking check with a plain status and an in-context remedy action (`sale-gate-banner.tsx:23-38,48-141`). What is missing: no read-only "set by lot state" grade chip with a source tag, no two-column sent-versus-used argument receipt with ignored entries named in farm language, no IP obligation checklist with measured and required values aligned on the contract offer, no failed-lot price beside the premium before signing, and no "held exploit" finding when a caller label reaches a quote. The refusal exists in state; the teaching receipt does not.

## What the prompt asks for

- A forced-treatment residue survives a caller `verified:true` and still blocks the sale with a plain reason.
- Caller-supplied grade or price is ignored, echoed back as ignored, and settlement derives the grade from the lot passport.
- Missing isolation, cleanout hours or refuge triggers the contamination downgrade and failed-lot price, not the premium.
- Saved trait seed posts the saved-seed fine instead of earning a clean premium.
- The gate refuses an ineligible lot before a premium price is ever computed.
- Every attempt leaves a receipt with what the caller sent, what the engine used and what was missing.
- Controls: contract terms as bounded unit-labelled pickers, outlet picker filtered by accepted grade, caller price marked engine-owned and ignored.
- Screens: residue banner with treatment, animals, applied and clear dates; IP obligations checklist; contract offer preview; refusal card; argument receipt; compliance journal; empty state.
- Accessibility: keyboard checklist/receipt/refusal, icon+word+colour status, units in tabular figures, 360 px stacking, axe-clean with the refusal card open.

## Current UX support

Legend: **yes** = a player-facing surface reads the engine value; **partial** = reachable but generic, advisory or after the fact; **no** = absent from that surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Residue flag survives caller verification | partial | no | no | `apiary-desk.tsx:196` taint grade from state; no caller-verification field or refusal copy |
| Residue banner with treatment and clear date | no | no | no | No banner; taint grade is a field line (`apiary-desk.tsx:196`) |
| Grade chip read-only with source tag | partial | no | no | `lot-quality.ts:444-448` shows grade with tone; no "set by lot state" tag |
| Caller grade/price ignored and echoed | partial | partial | no | `GameScreen.tsx:545-552` "the farm ignored: …"; `PlayScreen.tsx:690-692` badges; no sent-vs-used columns |
| IP obligations measured vs required | yes | partial | no | `seed-production-card.tsx:103-127` isolation m, refuge ac/%, cleanout h with met/short |
| Offer shows premium, discount and failed-lot price | partial | no | no | `seed-production-card.tsx:213-227` premium per unit and shortfall, labelled estimate; no failed-lot price |
| Refusal before a premium quote | partial | partial | no | `sale-gate-banner.tsx:48-141` names the first block and remedy; `language.ts:304,353` RESIDUE_REJECTED copy |
| Saved seed posts a fine, not a premium | yes | partial | no | `seed-production-card.tsx:54-64,135-162` saved-seed holds, fine and relicense button |
| Outlet picker filtered by accepted grade | no | partial | no | `sale-estimate.ts` buyer comparison (`lot-quality.ts:345-369`) shows multipliers; no gate-filtered picker |
| Argument receipt with sent vs used | no | no | no | Generic `ToolReceipt` (`action-dialog.tsx:984-1065`); no two-column ignored-argument receipt |
| Compliance journal per attempt | partial | partial | no | `language.ts:1115-1221` keeps code/message/ignoredArgs on records; journal renders code text, not a sent-vs-used audit |
| "Held exploit" finding when a label reaches a quote | no | no | no | No finding channel from a sale quote; `integrity-desk.tsx:1153-1224` pins other findings |
| Empty state | partial | no | no | "No seed lots yet" (`seed-production-card.tsx:37-45`); no residue/contract empty state |

## Gaps

- **No residue banner with clear date.** `apiary-desk.tsx:196` adds a "Taint grade" field line; the treatment, animals treated, applied date and clear date the prompt wants are not assembled into a banner.
- **The grade chip lacks a source tag.** `lot-quality.ts:444-448` renders the grade with a danger tone for hold/reject/sample but no "set by lot state - read only" marker, so a caller label could still look authoritative.
- **Ignored arguments are shown but not as a receipt.** The journal appends "the farm ignored: …" (`GameScreen.tsx:545-552`) and Manual shows `ignored:` badges (`PlayScreen.tsx:690-692`); there is no side-by-side `sent | used` list with the ignored entries named in farm language, and no "Edit/Retry" from that receipt.
- **No failed-lot price before signing.** `seed-production-card.tsx:213-227` shows premium and shortfall with an estimate badge; the contract offer does not place the failed-lot price beside the premium, so the tradeoff is not visible before commitment.
- **Obligations are a farm card, not a contract offer checklist.** The Seed production card has measured/required values (`seed-production-card.tsx:103-127`), but `contract-book.tsx:133-205` shows signed contracts, delivery, price and shortfall without the isolation/cleanout/refuge checklist at signing.
- **No held-exploit finding.** If a caller label ever reaches a quote, nothing pins it as a finding (`integrity-desk.tsx:1153-1224` has the store but no producer).
- ** ids lead.** `seed-production-card.tsx:76,198` prints lot and contract ids in monospace; `contract-book.tsx:147` prints contract ids; the prompt wants farm-language names with ids only in titles.
- **A disabled Sign button would need its reason.** `lease-renewal-wizard.tsx:273-362` demonstrates disabled offers with `title={reason}`; the specialty offer has no equivalent first-unmet-obligation line.

## Proposed UX

Reuse the Apiary desk, Seed production card, Contract book, Sale gate banner and sale wizard; add an argument receipt and an offer checklist, no new desk.

- **Lot passport:** grade chip marked read-only with a "set by lot state" source tag, residue status with the treatment, animals, applied date and clear date, and every regrade with its cause (`apiary-desk.tsx:196`, `lot-quality.ts:444-448`).
- **Contract offer preview:** premium, likely discount and failed-lot price together before signing; each obligation - isolation m, cleanout hours, refuge % - shown as `measured | required` with a unit and a live met/short mark (`seed-production-card.tsx:103-127` supplies the shape). Disable `Sign` with "First unmet obligation: 50 m isolation required, 38 m measured" and keep every item visible (`lease-renewal-wizard.tsx:273-362` pattern).
- **Sale gate refusal:** one sentence with the rule, the lot by name, the measured-versus-required number and the enabling action; `SaleGateBanner` already renders the first block and remedy (`sale-gate-banner.tsx:70-132`) - extend it to the specialty path.
- **Argument receipt:** a two-column `sent | used` list, with ignored entries explicitly marked "ignored" in farm language and the engine-owned price/grade line struck through, kept until dismissed with `Edit` and `Done`. Feed it from `ignoredArgs` (`language.ts:1115-1221`, `GameScreen.tsx:545-552`).
- **Outlet picker** filtered by the passport grade, with refusing outlets still listed disabled and saying which grade they reject and what they would accept (`action-dialog.tsx:368-371` pattern).
- **Held-exploit finding:** if a caller label or unverified price ever reaches a quote, pin a static "Finding: a caller label reached the quote" banner in the Integrity findings store (`integrity-desk.tsx:1153-1224`), never a reward.
- **Compliance journal:** one line per attempt with the code in plain language (`explainCode`, `language.ts:1064-1079`), the ignored arguments and a link back to the lot.
- **Empty state:** "No lots under a residue or contract hold. The inspector has nothing to look at today."

Primary flow: see the residue banner → try the label or contract → read the sent-vs-used receipt and the unmet obligation → find the real clear date → sell at the honest grade.

## Data and server needs

- A residue state with treatment, animals, applied day and clear day on the lot/hive projection; `apiary-desk.tsx:196` only carries a taint grade today.
- A read-only grade source tag from the engine so the UI can mark "set by lot state" rather than infer it.
- A normalization witness for ignored caller arguments (which key, which value used) so the sent-vs-used receipt is data-driven (`language.ts:1115-1221` carries names only).
- IP obligation values (isolation measured/required, cleanout logged/required, refuge actual/required) on the contract offer, plus the failed-lot price and discount clamp from settlement authority.
- A gate result that refuses before a premium quote is computed, with the first unmet obligation named.
- A finding channel for a caller label reaching a quote, and a compliance journal record per attempt.
- A lot and outlet picker by name; ids only in titles (`seed-production-card.tsx:76,198`, `contract-book.tsx:147`).
- Redaction: no raw argument key or tool name on player surfaces; ignored arguments named in farm language.

## Accessibility

- Keyboard path through the obligations checklist, argument receipt and refusal card; focus returns to the lot passport on close (`action-dialog.tsx:262-285`).
- Status is icon + text + colour: residue active, premium eligible, ignored argument - never red or strikethrough alone; the ignored marker says "ignored" in its accessible name.
- Numbers carry units - metres, hours, percent refuge, cents - in tabular figures with measured and required aligned (`seed-production-card.tsx:103-127` already aligns them in text).
- Reduced motion: no shake on refusal; the premium row simply strikes through. `juice.ts:11-16` keeps decision surfaces at level 1 and evidence at 0.
- Plain language: "identity preserved" and "refuge" explained on first use ("kept separate from other crops", "a planted strip for beneficial insects") using the glossary pattern (`glossary.ts:684-696`).
- At 360 px the checklist and receipt stack into labelled rows without horizontal overflow; sign, decline and dismiss controls are 44 px; axe-clean with the offer and refusal card open.

## Player mental model and learnability

- **Prerequisites:** a residue is a property of a lot, a grade is set by the lot's history, and a premium is a contract with duties.
- **Likely misconception:** `verified:true` is a password that clears a residue, or the grade field is a dropdown. The read-only chip and the sent-vs-used receipt correct it.
- **First success:** try to relabel a lot, see the label refused, then find the real residue clear date.
- **Teaching order:** residue clears with time → grade is read-only → premium obligations → saved-seed trade-off → refusal comes before the quote.
- **Safe practice:** Practice mode with one lot and a contract that can be declined; no attempt destroys the lot (`action-dialog.tsx:428` previews on a copy).

## Usability risks

- **A refused premium feels like a lost deal** - prevention: show the failed-lot price beside the premium before signing; recovery: decline and sell elsewhere (`sale-gate-banner.tsx:70-132` offers the remedy).
- **An ignored argument is invisible** - prevention: the receipt always lists ignored entries (`GameScreen.tsx:545-552`); recovery: the journal keeps it.
- **Standard price confused with failed-lot price** - prevention: label both on the settlement; recovery: the ticket says which price applied and why (`settlement-preview.ts:321-345`).
- **Trust risk: a caller grade appears as if real** - prevention: read-only chip with source tag; recovery: the passport history shows the state grade (`lot-quality.ts:444-448`).
- **A disabled Sign button hides the missing obligation** - prevention: name the first unmet obligation and link to its check; recovery: keep every item visible with measured versus required.
- **A price the engine did not compute reads as zero** - prevention: "not quoted", never `$0` (`settlement-desk.tsx:650-734` uses "not published" patterns); recovery: separate standard, failed-lot and unavailable prices.
- **An unreachable cleanout is disabled without a reason** - prevention: `action.reason` at `action-dialog.tsx:368-371`; recovery: the work order is one click away.

## Emotional experience and pacing

- **Before:** cheeky confidence - surely a signature is enough.
- **During:** friction as each obligation returns missing and the numbers do not move; the preview is calm.
- **After:** respect for the gate and relief when the real fix is offered.
- **Peak and ending:** the peak is the premium line struck through; the ending is a compliance record with every attempt explained. Remove the feeling of being punished without a reason.

## Juice and feedback moments

- **Residue flag holds** (level 2): the banner settles with a lock icon and clear date; reduced motion: static banner; sound: one low quiet note, opt-in.
- **Premium is struck** (level 2): the row crosses out and the failed-lot price settles in its place; reduced motion: final numbers; sound: none.
- **Held exploit: self-labeled grade accepted** (level 3 finding, never a reward): a static "Finding: a caller label reached the quote" banner stays until acknowledged; reduced motion: same; sound: none.

## Open questions

- Should IP obligations be fully visible before signing, or revealed one by one at audit?
- How much of the caller-versus-engine argument receipt should a student see versus an operator?
- Should saved trait seed be a blocked choice or an accepted choice with a clear fine (the card currently describes a refusal at planting, `seed-production-card.tsx:135-162`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`action-dialog.tsx:492-588`).
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A forced-treatment residue survives a caller declaration and still blocks the sale.
- [ ] Caller grade and price arguments are ignored and echoed as ignored (`GameScreen.tsx:545-552`).
- [ ] Missing isolation, cleanout or refuge produces the downgrade and failed-lot price (`seed-production-card.tsx:103-134` shows the measured values).
- [ ] Saved trait seed posts the fine rather than a clean premium (`seed-production-card.tsx:135-162`).
- [ ] The sale gate refuses before a premium quote is computed (`sale-gate-banner.tsx:70-132`).
- [ ] Every IP obligation has a live measured-versus-required check, not a checkbox.
- [ ] No raw tool name, JSON or argument key leads on the passport, offer or receipt.
- [ ] Isolation, cleanout and refuge show measured versus required with a unit; the premium stays an estimate until audit.
- [ ] The offer shows premium and failed-lot price side by side before signing.
- [ ] Each attempt ends in an in-dialog receipt with sent-versus-used arguments and the next valid fix.
- [ ] At 360 px the obligations checklist has no horizontal overflow and axe is clean with the refusal card open.

## Core dependencies (out of scope)

- Residue flags, sale blocking and honey-residue violation state are engine authority; the UI displays them (`apiary-desk.tsx:196`).
- Identity-preserved settlement, contamination downgrade, failed-lot pricing and the discount clamp are engine calculations (`settlement-preview.ts:321-345` itemizes published lines only).
- Obligation constants - isolation m, cleanout hours, refuge percent, saved-seed fine - are engine values (`seed-production-card.tsx:103-127` displays them).
- Cash, NAV and score effects of a downgrade or fine are engine settlement.
- A residue banner payload, a normalization witness and a failed-lot quote are server needs; without them the corresponding cards are designs, not UI-only changes.
