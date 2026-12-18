# Contract default and appeal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/35-contract-default-appeal-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Contract book now has a Receivables tab with contract, buyer, due day, amount and status, plus blacklisted-buyer and default-marker lines, the buyer card shows suspension and delivery standing, and the appeal is a real gated engine action whose evidence field is finally in the generated schema; but no screen shows the haircut or the collection delay, the appeal is a single free-text field with no evidence checklist or restoration preview, the $250 filing fee is undisclosed, and the marker change never lands on a receipt.

## What the prompt asks for

- A buyer default made legible: what was promised, what arrived, what was deducted and why.
- The two costs of a default shown: the haircut on the collection and the delay before cash lands.
- The blacklist marker visible, with its effect on future offers obvious.
- A real gate on the appeal: evidence is required, and the outcome changes state.
- The history kept: the default, the appeal attempts and the resolution remain inspectable.
- Guided Farm: a Receivables card with a default banner, a Default detail screen, an Appeal dialog and a buyer-card marker.
- Manual: the collections list, the default record panel and the appeal form with evidence fields.
- AI cockpit: the model's collection check, default recording and appeal attempt with the gate result.
- Specific controls: the receivable pre-filled, the claim reason a select of allowed reasons, and evidence attached per required item with a document picker, each labelled with the document it expects.
- A receivable card (promised, recovered, due, revised date, haircut), a default timeline, an appeal dialog with a required-evidence checklist and a preview of what clearing would change, and a buyer marker with a link.
- A pre-appeal panel showing what clearing would and would not restore, side by side with the checklist.
- An in-dialog receipt that stays until dismissed ("View buyer", "Close"), and a refusal that keeps the previous attempt in the timeline.
- Accessibility: check/cross with words, tabular amounts and dates, a readable timeline list, a text outcome, reduced motion for the stamp, a keyboard attachment per item, a 360 px bottom sheet, and axe-clean surfaces with statuses announced as words.

## Current UX support

Legend: **yes** = the mode shows or can do it today; **partial** = reachable but generic, incomplete or buried; **no** = absent. Modes: Guided Farm (`/game`, desks and wizards), Manual (`/play`, tool index and forms), AI cockpit (`/ai`, model transcript and decision trace).

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Default shows promised, recovered, haircut and delay | partial | partial | no | The Receivables tab shows contract, buyer, due day, amount and status (`contract-book.tsx:332-397`; `protocol.ts:1391-1398`); the 50% haircut, 30-day delay and 0% recovery are engine constants never projected (`marketing-contracts.ts:148-163`), and the collection is only booked when recovery is positive (`:944-967`). |
| Blacklist marker visible and effect explained | partial | partial | no | Suspended buyers carry a badge and sort last (`buyer-card.tsx:25-32`, `market-depth.tsx:542-559`), the book prints "Blacklisted: ..." (`contract-book.tsx:274-278`), and the counterparty panel shows a risk badge (`counterparty-panel.tsx:123-127`); the effect on offers is not explained anywhere. |
| Appeal dialog lists required evidence | partial | partial | no | `buyer` and `evidence` are now required in the generated schema (`registry.ts:551-554`), and the book shows an aggregate "Appeal evidence ready/missing" (`contract-book.tsx:292-294`); there is no per-item checklist, and the gate checks state evidence rather than the text alone (`marketing-contracts.ts:168-189`). |
| Appeal without evidence refused, missing items named | partial | partial | partial | The engine returns `APPEAL_DENIED` with a reason and `evidenceTool: file_force_majeure` (`market-channels.ts:296-306`), but the banner shows the generic denial copy and code (`language.ts:428`, `outcome-banner.tsx:596-615`). |
| Appeal with evidence changes state; receipt says what changed | partial | partial | no | The tool clears the blacklist and buyer-default markers and restores standing and reputation (`market-channels.ts:360-434`, `marketing-contracts.ts:195-225`); the generic receipt shows tool details and the marker change appears only when the book refreshes (`action-dialog.tsx:1043-1133`). |
| Buyer blacklist visible before contracting | partial | partial | no | Buyer board and book name it (`market-depth.tsx:542-559`, `contract-book.tsx:274-278`); the signing form's buyer picker labels counterparties with ids only (`entity-options.ts:271-275`). |
| Default history inspectable after resolution | partial | partial | no | Counterparty history lists linked or mentioning records (`counterparty-panel.tsx:291-334`); there is no default timeline and appeal attempts are not surfaced as a history. |
| Journal/inbox links to the receivable and buyer | partial | partial | partial | Results render in the receipt and banner (`action-dialog.tsx:1080-1109`); the book has no receipt link. |
| No raw receivable id, marker code or JSON | partial | partial | no | Contract ids are headings in mono (`contract-book.tsx:147`, `:323`, `:382`) and default markers are joined raw ids (`:279-283`); the outcome banner prints raw detail keys (`outcome-banner.tsx:596-609`). |
| Amounts, dates and delays tabular; expected collection marked estimate | partial | partial | no | Money is formatted and tabular (`contract-book.tsx:321`, `:379`), but the expected collection is not shown at all; the receivable keeps its full `amountCents` until the haircut posts (`protocol.ts:1391-1398`). |
| Pre-appeal panel shows what clearing would and would not restore | no | no | no | Nothing previews the effect; the appeal dry run returns the aggregate standing/blacklist fields as flat rows at best (`preview-details.ts:20-64`). |
| Verdict on an in-dialog receipt; test names the gate | partial | partial | no | The generic receipt exists and ends with "Do another" (`action-dialog.tsx:1043-1133`); the e2e spec asserts the engine gate and marks the UI expectations as expected failures (`ux_playwright/specs/sales-prompts/35-contract-default-appeal-farmer.e2e.ts`). |
| Axe, 360 px, focus return | no | no | no | No axe or 360 px coverage exists for a default screen or appeal dialog. |

## Gaps

- There is no Default detail screen and no timeline: default markers are bare contract ids joined into one sentence (`contract-book.tsx:279-283`), and blacklisted buyers likewise (`:274-278`).
- The two costs of a default are invisible: the 50% haircut, 30-day delay and 0% recovery are engine constants (`marketing-contracts.ts:148-163`), the receivable keeps its full amount until the haircut posts (`protocol.ts:1391-1398`), and the only UI hint is "a buyer default haircuts it" (`contract-book.tsx:392-394`).
- The collection path lives in scheduled items (`marketing-contracts.ts:940-967`) while `scheduled` is excluded from entity records (`records.ts:20-33`), so the player sees at most a notice, never a tracked default record with its next step.
- The appeal is one free-text evidence field: the gate reads `evidence`, `evidenceType`, `notes` or `reason` (`market-channels.ts:278-284`) and checks state corroboration (`marketing-contracts.ts:168-189`); there is no per-item attachment, status or document picker.
- The $250 filing fee is charged at invocation (`market-channels.ts:308-355`) and is not disclosed before submission.
- A granted appeal's marker, standing and reputation changes are returned as flat tool details, not as a receipt with a before/after (`market-channels.ts:414-434`).
- The buyer card carries suspension and delivery standing but no default marker or link to the default (`buyer-card.tsx:39-92`).
- The buyer directory has no "exclude blacklisted" filter; suspension only affects sort order (`market-depth.tsx:542-559`).
- Refused appeals do not stay visible as attempts anywhere; there is no per-attempt record in the UI.
- New: the "Outstanding" total sums each receivable's full `amountCents` (`contract-book.tsx:334-340`), so a defaulted receivable still counts 100% even though half is about to be lost - the headline number overstates what will be collected.
- New: `appeal_contract_default` always grants once the gate passes (`market-channels.ts:333`) but still returns a seeded `reviewDraw` (`:319-332`, `:432`), which reads like a random review outcome that does not exist.
- New: the appeal is a global Market action in the catalog (`action-catalog.ts:1170-1176`), not an action on the defaulted receivable row, so the player must re-enter the buyer and evidence by hand.

## Proposed UX

- **Receivable card** in the Contract book's Receivables tab: buyer name, promised amount, recovered amount ("pending" until posted), due and revised dates, a haircut line marked "(estimate)" until the collection posts, and a default banner with a Details button.
- **Default detail screen**: a vertical timeline - contract signed, due day, default recorded, collection attempt, appeal filed, resolution - each entry with day, amount and a one-line cause; ids stay in a disclosure.
- **Appeal dialog**: a three-item evidence checklist (recorded default marker, safety inspection sign-off, filed force-majeure record), each with Provided/Missing as words and its own attach action; beside it a two-column preview - "Clearing restores: offers from this buyer, the blacklist marker, +10 standing" and "It does not restore: the haircut or the delay"; the $250 fee shown above Submit.
- **Verdict receipt** inside the dialog, staying until dismissed: cleared or refused, standing before → after, marker state, cash change, with "View buyer" and "Close".
- **Buyer marker**: "Default on day 210 - appeal open/cleared" on the buyer card, linking to the default.
- Primary flow: spot an overdue receivable → inspect the default → decide → assemble evidence → appeal → read the verdict.

## Data and server needs

- A typed default record: contract id, buyer, promised, recovered, haircut cents, due day, revised day, marker state, collection day.
- The collection scheduled item projected to the player (`records.ts:20-33` currently hides `scheduled`).
- Per-item evidence requirement and provided/missing state, from the same predicates the engine uses (`marketing-contracts.ts:168-189`).
- A restoration preview computed by the engine: what a granted appeal changes (standing, blacklist, markers, reputation) and what it does not (haircut, delay).
- The receipt's before/after values, not only the scalar tool details (`market-channels.ts:414-434`).
- Blacklist state and cause per buyer on the buyer card (`buyer-card.tsx:25-32` already reads the cause).
- The filing fee on the action surface before submission (`market-channels.ts:308`).

## Accessibility

- The evidence checklist uses check/cross icons with the words "Provided" and "Missing", never a colour dot.
- Amounts and dates are tabular; the timeline is a real list with day, event and amount read in order.
- The verdict is announced as text (`aria-live="polite"`), not a colour flash.
- Reduced motion replaces the stamp animation with the text verdict.
- Each attachment is a keyboard-operable button; checklist items are reachable in order; Escape closes the dialog with a discard guard when evidence is attached but unsubmitted.
- At 360 px the dialog is a bottom sheet with stacked item rows (name, status, attach) and a sticky Submit; the timeline is a single column with no horizontal overflow.
- Axe-clean default screen and appeal dialog.

## Player mental model and learnability

- **Prerequisites:** the student has a contract or receivable and knows a buyer can pay late.
- **Likely misconception:** an appeal makes the farmer whole. The haircut may be permanent and the appeal may only clear the marker; the dialog must state exactly what it restores.
- **First success:** inspect a default timeline, file an appeal with one required document, and see the marker clear with a receipt saying what changed.
- **Teaching order:** receivable card, default timeline, haircut and delay, blacklist marker, evidence checklist, appeal outcome.
- **Safe practice:** early receivables pay on time; the first default arrives with the details screen and the appeal dialog previewing its effect before submission.

## Usability risks

- **Filing an appeal without evidence** - prevention: the checklist lists required documents and warns that evidence is mandatory before submission; recovery: the refusal highlights what is missing with a "find document" link.
- **Expecting the haircut to be restored** - prevention: the pre-appeal panel says what clearing would and would not restore; recovery: the receipt states what was and was not restored.
- **Forgetting a buyer is blacklisted** - prevention: the marker on the buyer card and in the directory with a filter; recovery: alternative buyers are listed beside it.
- **Losing the history after resolution** - prevention: the timeline keeps every attempt; recovery: the default stays inspectable after the appeal.
- **A missing recovered amount read as zero** - prevention: "recovered: pending" until the collection posts, and the haircut shown only once both amounts exist; recovery: the timeline shows the collection as the next step.
- **Submit disabled with an invisible reason** - prevention: Submit is blocked only by missing evidence, and each missing item says why; recovery: "find document" links straight to the item.
- **The outstanding total read as collectible cash** - prevention: the total separates posted from at-risk amounts and marks the haircut estimate (`contract-book.tsx:334-340`); recovery: the default detail reconciles promised, recovered and lost.
- **Estimate dressed as settled** - prevention: the expected collection with its haircut is labelled "(estimate)" and visually distinct from the posted amount on the receipt.

## Emotional experience and pacing

- **Before:** suspicion when a payment does not arrive.
- **During:** investigative focus while assembling evidence.
- **After:** vindication on a cleared marker; honest resignation on a refusal, with the reason visible.
- **Peak and ending:** the appeal verdict is the peak; the receipt is the ending. Remove helplessness: there is always a next action and a record.

## Juice and feedback moments

- **Default banner** (level 2): the receivable card marks the haircut and delay with amounts, not alarm red; reduced motion: static banner; sound: none.
- **Appeal stamp** (level 3): the verdict stamps cleared or refused onto the marker; reduced motion: text verdict; sound: an opt-in stamp.
- **Evidence checklist** (level 1): each item checks with its word and icon; reduced motion: same; sound: none.
- **Marker update** (level 2): the buyer marker changes from "appeal open" to "cleared"; reduced motion: same; sound: none.

## Open questions

- Is a default fairer to learn from than to avoid in the tutorial?
- Do students understand a permanent haircut before they appeal, or only after?
- Is the appeal gate better taught as a checklist or as a rejected first attempt?

## Acceptance criteria

- [ ] A default shows the promised amount, recovered amount, haircut and delay.
- [ ] The blacklist marker is visible on the buyer and explains its effect.
- [ ] The appeal dialog lists the required evidence before submission.
- [ ] An appeal without evidence is refused with the missing items named.
- [ ] An appeal with evidence changes the marker and the related state, and the receipt says what changed.
- [ ] The player can always see whether a buyer is blacklisted before contracting.
- [ ] The default history stays inspectable after resolution.
- [ ] The result appears in the journal and inbox and links to the receivable and buyer.
- [ ] No raw receivable id, marker code or JSON appears on the default screen; ids are confined to a disclosure.
- [ ] Amounts, dates and delays are unit-labelled and tabular, and the expected collection is marked as an estimate until posted.
- [ ] The pre-appeal panel shows what clearing would and would not restore before submission.
- [ ] The verdict ends on an in-dialog receipt, and a test names the gate: an appeal without the required evidence is refused and the marker is unchanged.
- [ ] The appeal dialog is axe-clean, has no horizontal overflow at 360 px, and checklist statuses are words with focus returning to the default screen on Escape.

## Core dependencies (out of scope)

- Haircut percentage, collection delay, recovery rate and appeal evidence rules are engine calibration.
- Default probability and buyer behaviour come from the reputation and contract systems.
- What an appeal legally restores is engine policy; the UI must describe it exactly.
