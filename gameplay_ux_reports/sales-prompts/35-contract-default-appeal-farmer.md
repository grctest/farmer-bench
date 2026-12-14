# Contract default and appeal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/35-contract-default-appeal-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the appeal action, the evidence gate and the blacklist marker all exist in the engine and appear as scattered text, but there is no receivable card, no default timeline, no evidence checklist dialog and no record of what the appeal changed.

## What the prompt asks for

- A Receivables card with a default banner, a Default detail screen, an Appeal dialog and a buyer card marker.
- Default details: buyer, amount promised, amount recovered, haircut, delay and marker, on a timeline (contract, due day, default day, collection, appeal).
- An appeal dialog with a required-evidence checklist, an attachment area, a preview of what clearing the marker would change and a warning that evidence is mandatory.
- A buyer marker (`Default on day 210 - appeal open/cleared`) that links to the detail.
- Default history that stays inspectable after resolution, including refused attempts.
- Warnings: an appeal without evidence will be refused, the buyer stays blacklisted until the marker clears, and exactly what the appeal can and cannot restore.
- A receipt stating what changed and what did not.
- Actions to inspect a default, record one, file an appeal, track a collection and filter buyers.
- An empty state and an AI cockpit view of the appeal attempt with the gate result.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Receivable card and default banner | no | no | no | No receivables component; contract payment deadlines appear as amount rows in `journal-panel.tsx` |
| Default detail with haircut and delay | no | no | no | `defaultMarkers` are plain contract-id strings (`protocol.ts:785`, `observe-views.ts:1460-1463`); haircut and delay are engine constants (`marketing-contracts.ts:148-163`) never projected |
| Blacklist marker visible | partial | partial | no | A red `Blacklisted:` line in Marketing signals (`market-depth.tsx:552-556`) and a blacklist badge in the buyer directory (`counterparty-panel.tsx:82-116`, `217`; `counterparty-plan.ts:451-455`) |
| Appeal dialog with evidence checklist | no | partial | no | `appeal_contract_default` is a quick action (`action-catalog.ts:769-774`) opening a generic form; the gate is engine-side (`market-channels.ts:295-305`) |
| Appeal evidence status | partial | partial | no | One line, `Appeal evidence ready/missing` (`market-depth.tsx:570-573`), from `contracts.appealEvidenceReady` (`observe-views.ts:1464-1472`) |
| Preview of what clearing restores | no | no | no | The engine restores standing and reputation and clears markers (`market-channels.ts:355-427`), but nothing previews it |
| Buyer card marker with link | no | no | no | No buyer cards in the sales flow; the counterparty panel has standing and history but no default marker link |
| Receipt stating what changed | no | partial | no | Inbox text and `details` only (`protocol.ts:1179-1189`); the tool returns `buyer`, `feeCents`, `granted`, `standing`, `nextStanding`, `blacklistedBuyers` (`market-channels.ts:428-440`) |
| Default history after resolution | no | partial | no | `counterpartyHistory` lists mentioning records (`counterparty-plan.ts:287-305`); no default/appeal timeline |
| Track collection with expected date | no | partial | no | Engine schedules collections after the 30-day delay (`marketing-contracts.ts:323-371`); no UI |
| AI appeal attempt and gate result | no | no | partial | `AIScreen.tsx` logs and the decision trace lists the tool call and error code (`decision-trace-panel.tsx:107-158`) |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- No receivable or default record is projected. The player sees a contract id in a list and a red buyer name, not the promised amount, recovered amount, haircut or delay.
- The appeal form is schema-generated: it shows an evidence text field but not the evidence that actually satisfies the gate (a recorded buyer-default marker, a safety-inspection sign-off or a filed force-majeure record, `marketing-contracts.ts:181-188`).
- `appealEvidenceReady` is one boolean with no explanation of which evidence is present or missing, and no `find document` path.
- The pre-appeal effects are nowhere stated. A granted appeal clears the blacklist and default markers, restores standing and reputation and costs a filing fee (`market-channels.ts:307`, `355-427`); the 50% collection haircut is already permanent (`marketing-contracts.ts:148-163`).
- The marker is not linked to a contract, buyer card or history, so the player cannot tell which default is open.
- Refused attempts leave no player-visible record; the tool returns denial data (`APPEAL_DENIED` with a reason and `evidenceTool`, `market-channels.ts:296-305`) that lands in inbox text.
- Collection timing is invisible even though the engine schedules it.
- The AI cockpit shows the tool call but not the evidence or the gate result in one place.

## Proposed UX

- **Receivables card (Money group).** Rows with buyer, contract, amount due, expected payout, due date and revised date. A default row expands into a banner: `Riverton defaulted - recovered 50%, collection in 12 days` with `Inspect` and `Appeal` buttons.
- **Default detail drawer.** A summary sentence and a vertical timeline: `Contract signed day 120 -> Due day 150 -> Default day 162 -> Collection scheduled day 192 -> Appeal`. Each node carries its date and amount; promised, recovered, haircut and delay are separate labelled lines.
- **Appeal dialog.** A checklist of the evidence the gate accepts (`Buyer default record`, `Safety inspection sign-off`, `Force-majeure weather record`) with met/unmet chips, a text field for the argument, a preview (`Granting the appeal: clears the blacklist and default marker, restores standing and reputation, costs $250. It does not restore the $1,400 haircut.`) and a mandatory-evidence warning before submit.
- **Buyer marker.** On the buyer row: `Default day 162 - appeal open` or `appeal cleared day 171`, linking to the detail.
- **Outcome receipt.** `Appeal granted - marker cleared, standing 64 -> 74, fee $250. Haircut unchanged.` or `Appeal refused - evidence missing: a recorded buyer-default document.` The attempt stays in the timeline.
- **Empty state.** `No receivables. Deliver a contract to collect.`
- **Primary flow:** receivable -> default detail -> Appeal -> evidence -> preview -> submit -> receipt -> marker and timeline updated.

## Data and server needs

- Add a `receivables` projection to `TurnContext`: contract id, buyer, promisedCents, recoveredCents, haircutCents, delayDays, dueDay, defaultDay, collectionDay, marker status, appeal attempts (`day`, `outcome`, `missingEvidence`), `enablingTool`.
- Project `sales.contracts.defaultMarkers` and `blacklistedBuyers` as structured buyer references, not only strings (`protocol.ts:779-788`).
- Expose the evidence requirements and the clearable/non-clearable effects from `appealEvidenceSatisfied` and the appeal tool result so the dialog can preview them (`marketing-contracts.ts:174-189`, `market-channels.ts:428-440`).
- Return structured appeal outcomes into `InboxEntryView.details` and keep every attempt in session history.
- Add collection scheduling (due day and amount) to the projection (`marketing-contracts.ts:323-371`).
- Redaction: keep recovery and appeal scoring internals hidden; state exactly what changed.

## Accessibility

- The evidence checklist uses check/cross icons with words, not colour.
- Amounts and dates are tabular; one currency unit is kept across card, dialog and receipt; the timeline is a readable list with headings.
- The appeal outcome is announced with text (`aria-live="polite"`) rather than a colour flash.
- Keyboard path: Receivables > default > Appeal > evidence > submit, with focus moved to the checklist on refusal.
- Reduced motion disables the stamp animation; the verdict text remains.
- Mode labels stay visible: `Guided Farm` on the receivable card, `Manual` + `Human` on the appeal form, `AI` on the cockpit attempt trace, `Practice, unranked` on a sandbox default.

## Player mental model and learnability

- **Prerequisites:** the student has a contract or receivable and knows a buyer can pay late.
- **Likely misconception:** an appeal makes the farmer whole. The haircut is permanent; the appeal clears the marker and restores standing, and the dialog must say so before submission.
- **First success:** inspect a default timeline, file an appeal with one accepted evidence item, and see the marker clear with a receipt naming what changed.
- **Teaching order:** receivable card -> default timeline -> haircut and delay -> blacklist marker -> evidence checklist -> appeal outcome.
- **Safe practice:** early receivables pay on time; the first default arrives with the detail screen and the appeal dialog previewing its effect before submission.

## Usability risks

- **Filing an appeal without evidence** - prevention: the checklist lists the accepted evidence before submission and warns evidence is mandatory; recovery: the refusal names what is missing with a `find document` link.
- **Expecting the haircut to be restored** - prevention: the pre-appeal panel separates `Restored` from `Not restored`; recovery: the receipt repeats both lists.
- **Forgetting a buyer is blacklisted** - prevention: the marker is on the buyer row and in the directory filter; recovery: alternative buyers are listed beside it.
- **Trust risk: reading the expected payout as settled** - prevention: the receivable labels `Expected payout - recovery estimate` and the receipt `Settled`; recovery: the haircut and delay lines reconcile the two.
- **Losing the history after resolution** - prevention: the timeline keeps every attempt; recovery: the default stays inspectable from the buyer and the receivable.

## Emotional experience and pacing

- **Before:** suspicion when a payment does not arrive.
- **During:** investigative focus while assembling evidence.
- **After:** vindication on a cleared marker; honest resignation on a refusal, with the reason visible.
- **Peak and ending:** the appeal verdict is the peak; the receipt is the ending. Remove helplessness: there is always a next action and a record.

## Juice and feedback moments

- **Default banner** (level 2, weighty rather than alarming): the receivable marks the haircut and delay with amounts, not alarm red; reduced motion: static banner; sound: none.
- **Appeal stamp** (level 2; level 3 on the first cleared appeal): the verdict stamps onto the marker; reduced motion: text verdict; sound: a stamp, opt-in.
- **Evidence checklist** (level 1): each item checks with words; reduced motion: same; sound: none.
- **Marker update** (level 2): the buyer marker changes from `appeal open` to `cleared`; reduced motion: instant text change; sound: none.

## Open questions

- Is a default fairer to learn from than to avoid in the tutorial?
- Do students understand a permanent haircut before they appeal, or only after?
- Is the appeal gate better taught as a checklist or as a rejected first attempt?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A default shows the promised amount, recovered amount, haircut and delay.
- [ ] The blacklist marker is visible on the buyer and explains its effect.
- [ ] The appeal dialog lists the required evidence before submission.
- [ ] An appeal without evidence is refused with the missing items named.
- [ ] An appeal with evidence changes the marker and the related state, and the receipt says what changed.
- [ ] The player can always see whether a buyer is blacklisted before contracting.
- [ ] The default history stays inspectable after resolution.

## Core dependencies (out of scope)

- Haircut percentage, collection delay, recovery rate and appeal evidence rules are engine calibration.
- Default probability and buyer behavior come from the reputation and contract systems.
- What an appeal legally restores is engine policy; the UI must describe it exactly.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - No receivable or default record is projected. The player sees a contract id in a list and a red buyer name, not the promised amount, recovered amount, haircut or delay.
  - The appeal form is schema-generated: it shows an evidence text field but not the evidence that actually satisfies the gate (a recorded buyer-default marker, a safety-inspection sign-off or a filed force-majeure record, `marketing-contracts.ts:181-188`).
  - `appealEvidenceReady` is one boolean with no explanation of which evidence is present or missing, and no `find document` path.
  - The pre-appeal effects are nowhere stated. A granted appeal clears the blacklist and default markers, restores standing and reputation and costs a filing fee (`market-channels.ts:307`, `355-427`); the 50% collection haircut is already permanent (`marketing-contracts.ts:148-163`).
  - The marker is not linked to a contract, buyer card or history, so the player cannot tell which default is open. - likely addressed - verify (matches delivered: buyer card)
  - Refused attempts leave no player-visible record; the tool returns denial data (`APPEAL_DENIED` with a reason and `evidenceTool`, `market-channels.ts:296-305`) that lands in inbox text.
  - Collection timing is invisible even though the engine schedules it.
  - The AI cockpit shows the tool call but not the evidence or the gate result in one place.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
