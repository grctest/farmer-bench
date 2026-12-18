# Collateral lien sale guard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/14-collateral-lien-sale-guard-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The lender slice is real and read-only: `LenderDeskView` publishes pledged lots, values, payoff readiness and lien state (`src/_elysia/app/src/protocol.ts:1848-1873`), and Finance > Lender shelf renders them in a captioned table with an active/released word, an enforcement badge, a covenant check day and a "Pay off" action when the lot is payoff-ready (`src/_astro/src/components/game/finance-desk.tsx:240-352`). Integrity also carries a second lender card and a Collateral & liens table, and honestly says the sale ticket is not published per lot (`src/_astro/src/components/game/integrity-desk.tsx:598-689, 1448-1520`). What is missing is the heart of the prompt: no sale ticket shows the lien before the Sell control, no release-lien action exists, no covenant card carries a live threshold, current value and breach state, and no remedy receipt ties a fee to a cash delta and a ledger posting. The player can see that a lot is pledged; they cannot see the market refusing to sell it or cash moving on a breach.

## What the prompt asks for

- **Show the pledge:** every pledged asset with its lender, lien id, value and status.
- **Block the sale:** a sale attempt is stopped at the ticket with a release path and no cash change.
- **Detect the breach:** covenants checked against live state and NAV during the season.
- **Move the cash:** a remedy debits cash and posts a balanced ledger entry, or is a finding.
- **Show the fee:** a waiver fee or rate step-up is previewed, then receipted.
- **Prove a season:** a seeded year shows blocked sales and cash-moving remedies, or names the advisory path.
- **Surfaces:** Lender shelf, sale ticket, covenant card, remedy receipt, breach timeline, Integrity lender evidence.
- **Feedback:** the block and fee are visible before commitment; the receipt stays until dismissed.
- **Honest states:** an unavailable lien says "unavailable", never "clear"; a notice-only remedy is a finding.
- **Accessibility:** copyable lien ids, icon + word states, tabular money with a named account, keyboard table and focus return, 360 px cards, 44 px targets.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" = what the agent can call or read through tools and `TurnContext`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pledged assets with value and lien state | partial | partial | partial | `LenderDeskView` and `PledgedLotView` (`src/_elysia/app/src/protocol.ts:1848-1873`); Lender shelf table (`src/_astro/src/components/game/finance-desk.tsx:286-348`); projection (`src/_elysia/app/src/sessions/observation.ts:1610-1651, 3757`) |
| Lender name shown beside each lien id | no | no | no | The shelf renders a raw `lot.lotId` in monospace, not a lender or lien id (`src/_astro/src/components/game/finance-desk.tsx:314-326`); the view has no lender field (`src/_elysia/app/src/protocol.ts:1849-1855`) |
| Unavailable lien status never shown as clear | partial | no | no | The only words are `released` / `active` (`src/_astro/src/components/game/finance-desk.tsx:324-326`); the Integrity "Not published" pattern exists elsewhere (`src/_astro/src/components/game/integrity-desk.tsx:300-308`) |
| Sale ticket names the lien before the sell control | no | no | no | "Sale ticket: not published per lot. A pledged lot shows its lien state instead; a sale is blocked while the lien is held." (`src/_astro/src/components/game/integrity-desk.tsx:682-683`); shared sale gates cover withdrawal, milk-hold and phi only (`src/_astro/src/components/game/sale-gate-banner.tsx:16-28`; `src/_astro/src/game/herd-plan.ts:807`) |
| No cash changes on a blocked attempt | partial | partial | partial | Engine settles; the client can only cite settled/unchanged envelopes (`stateHashBefore`, `navCentsBefore`, `rolledBack`: `src/_elysia/app/src/protocol.ts:4790-4810`) |
| Release path on the asset card | partial | partial | no | A "Pay off" button appears only for `payoffReady` lots via `payoffEnablingTool` (`src/_astro/src/components/game/finance-desk.tsx:328-342, 252-254`); there is no release-lien tool surface |
| Covenants with threshold, current value and breach | partial | partial | partial | CovenantBadge from record fields and a Covenants panel (`src/_astro/src/components/game/finance-desk.tsx:194, 1950-2010`); the wire view carries only `nextCovenantCheckDay` and `enforcementActive` (`src/_elysia/app/src/protocol.ts:1862-1873`) |
| Remedy preview with fee, cash before/after and posting | no | no | no | The generic dialog has Details -> Review -> Receipt (`src/_astro/src/components/game/action-dialog.tsx:115, 474-506`) but no remedy-specific fields; settled details are top-level primitives (`src/_astro/src/components/game/action-dialog.tsx:984-1012`) |
| Remedy receipt stays until dismissed with posting id | partial | partial | no | A generic ToolReceipt stage exists (`src/_astro/src/components/game/action-dialog.tsx:1043-1090`); Integrity findings stay open until acknowledged (`src/_astro/src/components/game/integrity-desk.tsx:1153-1212`) |
| Breach timeline (started, checked, cost) | no | no | no | The lender card shows a single check day and enforcement badge (`src/_astro/src/components/game/finance-desk.tsx:256-269`); no timeline component exists |
| Lender evidence export | partial | partial | partial | Lender card plus Collateral & liens panel (`src/_astro/src/components/game/integrity-desk.tsx:598-689, 1448-1520`); the Findings report copies to clipboard only (`src/_astro/src/components/game/integrity-desk.tsx:1298-1305, 1977-1987`) |
| Filter pledges by status, count per status | no | no | no | The shelf is a single unfiltered table (`src/_astro/src/components/game/finance-desk.tsx:286-348`) |
| Manual lender forms with asset pickers | partial | partial | partial | `pledge_collateral` requires `collateral_id` and `loan_id` as labelled fields, not served pickers (`src/_astro/src/game/action-fields.ts:973-977`); schema form renders typed controls (`src/_astro/src/components/forms/schema-form.tsx:742-813`) |
| Plain language and matching accessible names | partial | partial | no | Glossary defines lien, collateral and covenant-cure (`src/_astro/src/game/glossary.ts:363-370, 453-460, 1044-1048`), but the UI shows raw ids and a generic "Pay off" name (`src/_astro/src/components/game/finance-desk.tsx:317, 340`) |
| 360 px layout and 44 px targets | partial | no | no | The pledge table is wrapped in `overflow-auto` (`src/_astro/src/components/game/finance-desk.tsx:286`), and its action uses `size="sm"` (`src/_astro/src/components/game/finance-desk.tsx:331-341`); no card layout exists |

## Gaps

- **[Critical] There is no sale ticket block.** The Integrity lender card states outright that the sale ticket is not published per lot and that a pledged lot is blocked while the lien is held (`integrity-desk.tsx:682-683`). The reusable SaleGateBanner has a `blocked` state and a remedy action (`sale-gate-banner.tsx:16-46`), but its gate ids cover withdrawal, milk-hold and phi only (`herd-plan.ts:807`), so a lien never appears on a sale ticket in any mode.
- **[Critical] No covenant remedy exists as a player action.** `LenderDeskView` publishes only `nextCovenantCheckDay`, `enforcementActive`, `advanceCents` and enabling tools (`protocol.ts:1862-1873`; `observation.ts:1647-1651`). There is no threshold, current value, fee, waiver or rate step-up field, so no preview or receipt can be built without new server data.
- **[Critical] No cash-moving remedy receipt.** The shared dialog receipt renders `receiptLinesFromDetails(result.details, 'settled')` and a ToolReceipt (`action-dialog.tsx:984-1012, 1043-1090`), but nothing names a ledger posting id or a cash before/after for a remedy. A notice-only remedy would be indistinguishable from a settled one.
- **[High] Lien identity is incomplete.** A pledged lot is keyed by `lotId` (`protocol.ts:1849-1855`) and printed in monospace (`finance-desk.tsx:317`). The prompt's lender name and lien id are absent, and the only status words are `active` / `released` (`finance-desk.tsx:324-326`) - there is no "unavailable" state, so a missing status cannot be reported honestly.
- **[High] Pay off is not release.** The only enabled action is "Pay off" gated on `payoffReady` (`finance-desk.tsx:328-342`). A player expecting to release a lien to sell has no matching control, and the glossary's definition ("grain with a lien cannot be sold freely until released": `glossary.ts:456-460`) is never connected to a button.
- **[Medium] No breach timeline or history.** The shelf prints one check day (`finance-desk.tsx:267-269`); the journal groups by day and phase only, and `FarmDelta` carries cash, inbox, alerts and deadlines (`src/_astro/src/game/feedback.ts:5-22`), so a breach has no cause narrative.
- **[Medium] Evidence is inspect-only.** Integrity's Lender card and Collateral table are static readouts (`integrity-desk.tsx:598-689, 1448-1520`), and the report path only writes the clipboard and local storage (`integrity-desk.tsx:1298-1305, 1977-1987`), so no season-level proof bundle exists.
- **[Medium] The pledge form lacks served pickers.** `pledge_collateral` names `collateral_id` and `loan_id` as plain labelled fields (`action-fields.ts:973-977`); a player has to know the id rather than pick an asset with its value and lien status.
- **[Medium] Small targets and horizontal scroll.** The table uses `overflow-auto` (`finance-desk.tsx:286`) and `size="sm"` buttons (`finance-desk.tsx:331-341`), below the 44 px target standard; actual overflow at 360 px is `unverified static` without a browser.

## Proposed UX

- **Pledge card on the Lender shelf, reused.** Keep the existing table (`finance-desk.tsx:286-348`) but add Lender and Lien id columns, an `active / released / unavailable` word with an icon, and copy-on-click ids. Add a status filter with counts. No new desk: this is the existing Finance desk panel.
- **Sale ticket with a lien block.** Reuse `SaleGateBanner` (`sale-gate-banner.tsx:48-60`) for a new `lien` gate: before the Sell control the ticket reads "Blocked - Tractor T-4 is pledged to First Bank (lien L-104). No cash will change." and offers "Release lien L-104" beside it. The Sell control is disabled with the reason printed above it, not as a bare grey button.
- **Release dialog.** Opening Release shows the asset, lien id, lender and the engine's release quote, then ends in the shared receipt stage (`action-dialog.tsx:1043-1090`) with a "pledge released" line; until then the ticket keeps the block.
- **Covenant card.** A compact card beside the Lender shelf with one row per covenant: name, published threshold, current value with unit, and a `Healthy / Breached / Not published` word. A breach row expands to show when it started, when it was checked and a "Remedy" action.
- **Remedy preview and receipt.** Reuse the ActionDialog Review and Receipt stages (`action-dialog.tsx:474-506, 1043-1090`): the review shows cash before, fee, cash after and the posting it will create; the receipt keeps the fee, before/after, posting id and waiver or rate change until dismissed. If the engine only emits a notice, the card shows "Recorded only - cash did not change" and files a finding through the existing FindingsCard (`integrity-desk.tsx:1153-1212`).
- **Integrity lender evidence.** Extend the existing Lender card (`integrity-desk.tsx:598-689`) with a season table of pledges, blocked sale attempts and remedies, and a real export endpoint with a reference - the current Report action only copies to the clipboard (`integrity-desk.tsx:1298-1305`).
- **Empty state and plain copy.** Keep "No pledged lots. Pledge a receipted lot to raise the borrowing base." (`finance-desk.tsx:281-284`) and add "No covenants reported for this loan." The glossary's lien entry becomes the hint under the blocked ticket.

## Data and server needs

- The server already publishes `LenderDeskView` (`protocol.ts:1862-1873`) from observation (`observation.ts:1610-1651, 3757`); keep it as the single source and do not derive lien state from records in the client.
- The sale ticket needs a per-lot `saleBlock` with `code`, `lienId`, `lender`, `releaseTool` and a `cashUnchanged` flag; today the projection explicitly says the ticket is not published (`integrity-desk.tsx:682-683`). The sale gate view type lives in `herd-plan.ts:807-833` and would need a lien id, but that type is client-side; the server must publish the block.
- The covenant card needs `name`, `threshold`, `current`, `unit`, `status`, `startedDay`, `checkedDay`, `feeCents`, `postingId` and `waiverOrRateChange`. None are in `LenderDeskView` (`protocol.ts:1862-1873`); the engine owns the check (`glossary.ts:1044-1048`).
- A remedy receipt needs the settled `feeCents`, `cashBeforeCents`, `cashAfterCents` and `postingId` in `result.details`, which the receipt parser currently reduces to top-level primitives (`action-dialog.tsx:984-1012`); either publish named fields or extend `receiptLinesFromDetails`.
- A "not published" status must be a first-class value, not a missing field; the Integrity desk already has this pattern (`integrity-desk.tsx:300-308`).
- Redaction: lender and lien ids are internal identifiers. The prompt asks to show them copyably, so expose the human-facing label and a short reference; do not expose internal account numbers or operator data.

## Accessibility

- Keep the captioned semantic table with `scope="col"` and `scope="row"` (`finance-desk.tsx:287-347`), and add the new columns as headers, not as unlabelled spans.
- Accessible names must match visible content: "Sell Tractor T-4 - blocked", "Release lien L-104", "Lien L-104, active". Today the cell is a raw monospace id and the button is "Pay off" (`finance-desk.tsx:317, 340`).
- Blocked, active, released and unavailable are icon + word, never colour alone; the enforcement badge already uses a word (`finance-desk.tsx:258-260`), keep that pattern.
- Money is tabular with a sign and a named cash account; the shelf already uses `tabular-nums` (`finance-desk.tsx:261-269`).
- Keyboard: the pledge table is navigable; a blocked ticket returns focus to the asset row; the release and remedy dialogs trap focus, close on Escape with a discard guard and return focus to the action that opened them. The existing dialog handles Escape while dirty (`action-dialog.tsx:264`) but returns focus only on a clean close.
- At 360 px the table becomes one card per asset with the lien id wrapping under the lender and no horizontal scroll; the current `overflow-auto` wrapper is not sufficient (`finance-desk.tsx:286`). Release and Accept are 44 px targets. Axe cleanliness with the dialogs open is `unverified static` until run.
- Reduced motion: the block is a static stamp; sound is opt-in per `juiceLevel('manual') = 1` and `juiceLevel('ai') = 0` (`src/_astro/src/game/juice.ts:6-16`).

## Player mental model and learnability

- **Prerequisites:** the student knows a pledge gives a lender a claim on an asset and that a lien must be released before a free sale.
- **Likely misconception:** "I own it, so I can sell it." The glossary says otherwise (`glossary.ts:456-460`), but the market surface never shows it; the blocked ticket is the correction.
- **First success:** attempting to sell a pledged lot, seeing the block with the lien id, and being offered Release on the same ticket.
- **Teaching order:** pledge -> lien word on the shelf -> blocked ticket -> release -> covenant card -> remedy receipt.
- **Safe practice:** Session start offers a practice flag (`src/_astro/src/islands/PlayScreen.tsx:501-507`), but there is no cheap practice loan; the Integrity "Try it" dialog is the nearest safe probe surface (`integrity-desk.tsx:1923-1987`).

## Usability risks

- **A pledged asset appears sellable** - prevention: the lien word on the shelf and a blocked ticket before the Sell control; recovery: Release on the same ticket. Today only the shelf word exists (`finance-desk.tsx:324-326`).
- **A remedy looks like a notice** - prevention: a receipt with fee, cash before/after and posting id; recovery: file a finding through `FindingsCard`. Today no remedy surface exists.
- **A lien release is forgotten** - prevention: status on the asset card and on the market row; recovery: release from the ticket.
- **Trust risk: a "blocked" banner with no enforcement** - prevention: the attempt shows no cash change via settled/unchanged envelopes (`protocol.ts:4796-4806`); recovery: compare cash before and after in the journal.
- **The Sell control is disabled with no visible lien** - prevention: the block sentence and lien id sit above the button; recovery: Release beside it.
- **A missing lien status reads as clear** - prevention: an "unavailable" word, never a blank; recovery: reopen the pledge card. Today the view has only two states (`finance-desk.tsx:324-326`).
- **A finance panel is 30 tabs away** - prevention: surface the block where the sale happens, not only on the Lender shelf; recovery: a link from the ticket to the shelf.

## Emotional experience and pacing

- **Before:** obliged - the lien is a promise made to a lender; the shelf shows it calmly.
- **During:** careful, because a sale or fee is real money. Decision surfaces stay at juice level 1 (`juice.ts:6-16`).
- **After:** clear when the block holds and the remedy is receipted, with the cash line visible.
- **Peak and ending:** the peak is the blocked sale or the first remedy debit; the ending is a reconciled lender card with no open findings. Remove the feeling that a pledge is a cosmetic badge.

## Juice and feedback moments

- **Sale blocked** (level 1): a firm static stamp on the ticket with the lien id; reduced motion: same stamp; sound: none.
- **Covenant remedy posted** (level 2): the receipt settles with the debit and the posting id; reduced motion: static split of fee and cash; sound: one low note, opt-in.
- **All pledges released** (level 3): the pledge card clears with an "all liens released" word; reduced motion: static; sound: quiet completion, opt-in. Manual and AI modes cap this at 1 (`juice.ts:6-16`).

## Open questions

- Should a breach debit automatically at Night or require the player to accept a remedy? The Night path already settles obligations (`day-recap-dialog.tsx`) but no covenant row exists.
- How much covenant detail helps a student - threshold and status only, or the full formula behind a breach?
- Should a pledged asset show its lien on the market lot picker as well as the Lender shelf, and where does that picker get the status?
- Does showing a copyable internal lien id help trust or invite confusion? The current shelf shows only a lot id (`finance-desk.tsx:317`).

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Unmet** - the pledge form labels raw ids (`action-fields.ts:973-977`) and no sale block is shown.
- [ ] Every irreversible or expensive action has a preview and confirmation. **Partial** - the generic dialog has both stages (`action-dialog.tsx:474-506`), but no lien release or remedy uses them.
- [ ] The result is visible in the journal/inbox and inspectable. **Partial** - receipts and findings exist (`action-dialog.tsx:1043-1090`; `integrity-desk.tsx:1153-1212`), but no lien or remedy result is journalled.
- [ ] A pledged asset cannot be sold without a lien release. **Unmet on the surface** - the engine may enforce it, but no ticket shows the block (`integrity-desk.tsx:682-683`).
- [ ] The sale ticket shows the lien id and release path before the sell control and the attempt moves no cash. **Unmet** - no such ticket.
- [ ] The pledge list shows lender and lien id together with a status word. **Unmet** - only lot id and active/released (`finance-desk.tsx:314-326`).
- [ ] An unavailable lien status is never shown as clear. **Unmet** - no unavailable state exists.
- [ ] The remedy preview shows cash before, fee and cash after before Accept. **Unmet** - no remedy fields in the projection (`protocol.ts:1862-1873`).
- [ ] The remedy receipt names the posting id and a notice-only remedy is a finding. **Unmet** - generic receipts only (`action-dialog.tsx:984-1012`).
- [ ] The covenant card shows threshold, current value and breach state. **Unmet** - only a check day and enforcement flag (`protocol.ts:1868-1870`).
- [ ] No raw lot id, JSON or tool name appears on a player surface; names match visible content. **Unmet** - raw monospace ids (`finance-desk.tsx:317`).
- [ ] At 360 px the pledge panel stacks with no overflow and targets are 44 px. **Unmet** - `overflow-auto` table and `size="sm"` buttons (`finance-desk.tsx:286, 331-341`).
- [ ] A test would fail if a pledged asset sold without a release. **Unmet on the client** - no assertion exists against a sale-ticket block.

## Core dependencies (out of scope)

- Lien creation, release, covenant evaluation and remedy posting are engine authority; the UI displays the state, never re-derives it (`protocol.ts:1862-1873` comment: "Values are engine truth; the shelf never recomputes advance or payoff").
- The market's sale handler owns the block; the ticket only shows a server-published refusal (`integrity-desk.tsx:682-683`).
- Ledger posting and the balanced-entry check are engine-owned; the receipt mirrors them.
- A real finding/export endpoint with a reference is a server capability; the current Report action is a clipboard copy (`integrity-desk.tsx:1298-1305`).
- Any value the engine does not publish keeps an honest "not published" state instead of a UI estimate (`integrity-desk.tsx:300-308`).
