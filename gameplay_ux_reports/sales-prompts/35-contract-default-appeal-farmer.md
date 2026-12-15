# Contract default and appeal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/35-contract-default-appeal-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the Contract book already lists receivables, blacklisted buyers, default markers and whether appeal evidence is ready, the buyer card shows suspension and delivery standing, and the appeal is a real gated engine action; but no screen shows the haircut or the collection delay, the appeal is a generic one-field form with no evidence checklist or restoration preview, and the marker change never lands on a receipt.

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
| Default shows promised, recovered, haircut and delay | partial | partial | no | The receivables tab shows contract, buyer, due day, amount and status with one explanatory line (`contract-book.tsx:253-295`; `protocol.ts:1284-1291`); the haircut (50%) and 30-day delay are engine constants never projected (`marketing-contracts.ts:148-166`). |
| Blacklist marker visible and effect explained | partial | partial | no | Suspended buyers carry a badge and sort last (`buyer-card.tsx:24-31`, `market-depth.tsx:268-283`), the book prints "Blacklisted: ..." (`contract-book.tsx:227-231`), and the counterparty panel shows a risk badge (`counterparty-panel.tsx:122-126`); the effect on offers is not explained anywhere. |
| Appeal dialog lists required evidence | no | partial | no | The action is a generic form over `appeal_contract_default`; the only signal is the aggregate flag "Appeal evidence ready/missing" (`contract-book.tsx:245-247`), and the generated schema exposes no evidence field at all (`registry.ts:363-384`) even though the engine's gate needs an argument plus recorded evidence (`market-channels.ts:277-306`, `marketing-contracts.ts:174-193`). |
| Appeal without evidence refused, missing items named | partial | partial | partial | The engine returns `APPEAL_DENIED` with a reason and `evidenceTool: file_force_majeure` (`market-channels.ts:295-306`), but the banner shows the generic `CLAIM_DENIED`/code text (`language.ts:103-104`, `outcome-banner.tsx:450-462`). |
| Appeal with evidence changes state; receipt says what changed | partial | partial | no | The tool clears the blacklist and the buyer-default markers and restores standing and reputation (`market-channels.ts:355-419`, `marketing-contracts.ts:195-226`); the generic receipt shows money lines only and the marker change appears only when the book refreshes (`action-dialog.tsx:883-981`). |
| Buyer blacklist visible before contracting | partial | partial | no | Buyer board and book name it (`market-depth.tsx:268-283`, `contract-book.tsx:227-231`); the signing form's buyer picker labels counterparties with ids only (`entity-options.ts:255-276`). |
| Default history inspectable after resolution | partial | partial | no | Counterparty history lists linked or mentioning records (`counterparty-panel.tsx:290-333`); there is no default timeline, and notices are not surfaced as a history. |
| Journal/inbox links to the receivable and buyer | partial | partial | partial | Inbox entries carry `entityRefs` and `raw` (`manager.ts:197-228`); the book has no receipt link. |
| No raw receivable id, marker code or JSON | partial | partial | no | Contract ids are headings in mono (`contract-book.tsx:134`, `:279-280`) and default markers are joined raw ids (`:232-236`); the outcome banner prints raw detail keys (`outcome-banner.tsx:592-608`). |
| Amounts, dates and delays tabular; expected collection marked estimate | partial | partial | no | Money is formatted but the expected collection is not shown at all; the receivable `amountCents` is the full figure until the posted haircut (`protocol.ts:1284-1291`). |
| Pre-appeal panel shows what clearing would and would not restore | no | no | no | Nothing previews the effect; the appeal form's dry run returns the aggregate standing/blacklist fields as flat rows at best (`preview-details.ts:17-63`). |
| Verdict on an in-dialog receipt; test names the gate | partial | partial | no | The generic receipt exists (`action-dialog.tsx:883-981`); the prompt's e2e cases are all `test.fixme` stubs (`ux_playwright/specs/sales-prompts/35-contract-default-appeal-farmer.e2e.ts:17-24`). |
| Axe, 360 px, focus return | no | no | no | No axe or 360 px coverage exists for the default screen or appeal dialog. |

## Gaps

- There is no Default detail screen and no timeline: default markers are bare contract ids joined into one sentence (`contract-book.tsx:232-236`), and blacklisted buyers likewise (`:227-231`).
- The two costs of a default are invisible: the 50% haircut and the 30-day collection delay are engine constants (`marketing-contracts.ts:148-166`), the receivable keeps its full amount until the haircut posts (`protocol.ts:1284-1291`), and the only UI hint is "a buyer default haircuts it" (`contract-book.tsx:290-292`).
- The collection or write-off path lives in scheduled items and notices (`marketing-contracts.ts:921-1015`), while `scheduled` is excluded from entity records (`records.ts:19-31`), so the player sees at most a notice, never a tracked default record with its next step.
- The appeal is a generic form with no evidence field: the tool reads `evidence`, `evidenceType`, `notes` or `reason` (`market-channels.ts:277-283`), none of which survives the generated schema (`registry.ts:363-384`), so the gate (`marketing-contracts.ts:174-193`) cannot be satisfied from the dashboard and there is no per-item attachment or status.
- The $250 filing fee is charged at invocation (`market-channels.ts:307`) and is not disclosed before submission.
- A granted appeal's marker, standing and reputation changes are returned as flat tool details, not as a receipt with a before/after (`market-channels.ts:421-433`).
- The buyer card carries suspension and delivery standing but no default marker or link to the default (`buyer-card.tsx:38-91`).
- The buyer directory has no "exclude blacklisted" filter; suspension only affects sort order (`market-depth.tsx:268-283`).
- Refused appeals do not stay visible as attempts anywhere; there is no per-attempt record in the UI.

## Proposed UX

- **Receivable card** in the Contract book's Receivables tab: buyer name, promised amount, recovered amount ("pending" until posted), due and revised dates, a haircut line marked "(estimate)" until the collection posts, and a default banner with a Details button.
- **Default detail screen**: a vertical timeline - contract signed, due day, default recorded, collection attempt, appeal filed, resolution - each entry with day, amount and a one-line cause; ids stay in a disclosure.
- **Appeal dialog**: a three-item evidence checklist (recorded default marker, safety inspection sign-off, filed force-majeure record), each with Provided/Missing as words and its own attach action; beside it a two-column preview - "Clearing restores: offers from this buyer, the blacklist marker, +10 standing" and "It does not restore: the haircut or the delay"; the $250 fee shown above Submit.
- **Verdict receipt** inside the dialog, staying until dismissed: cleared or refused, standing before → after, marker state, cash change, with "View buyer" and "Close".
- **Buyer marker**: "Default on day 210 - appeal open/cleared" on the buyer card, linking to the default.
- Primary flow: spot an overdue receivable → inspect the default → decide → assemble evidence → appeal → read the verdict.

## Data and server needs

- A typed default record: contract id, buyer, promised, recovered, haircut cents, due day, revised day, marker state, collection day.
- The collection scheduled item projected to the player (`records.ts:19-31` currently hides `scheduled`).
- Per-item evidence requirement and provided/missing state, from the same predicates the engine uses (`marketing-contracts.ts:174-193`).
- A restoration preview computed by the engine: what a granted appeal changes (standing, blacklist, markers, reputation) and what it does not (haircut, delay).
- The receipt's before/after values, not only the scalar tool details (`market-channels.ts:421-433`).
- Blacklist state and cause per buyer on the buyer card (`buyer-card.tsx:24-31` already reads the cause).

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
