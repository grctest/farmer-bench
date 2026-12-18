# Warehouse receipt - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-09-warehouse-receipt.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Money desk's Lender shelf already shows a pledged-lot table with value, a `Receipt` yes/no column, `Payoff` ready/held, `Lien` active/released and a `Pay off` button (`finance-desk.tsx:314-348`), alongside advance, receipted grain, enforcement state and the covenant check day (`:257-269`). The Borrowing base panel adds collateral, borrowed, headroom and lien status (`:1240-1333`), and curated `Pledge collateral`, `Pay off a lien` and `Release a lien` actions exist (`action-catalog.ts:1367-1391`). The chain is therefore visible in fragments, but not as the prompt's one-lot card: there is no record-receipt entry point, no receipt id/issue day/status, no pledge preview with the 70% advance sentence and sale lock, no blocked-sale card naming the lien, and no release receipt with `Sell now`. The sale gate on a grain lot has no lien block at all (`sale-estimate.ts:189-249`), and lot ids are raw.

## What the prompt asks for

- Teach the chain: stored lot → receipt → pledge → advance → sale guard → payoff → release → sale.
- Keep each step on the same lot card so the player never loses track of committed grain.
- Show that the receipt is not a sale: ownership stays, but the lot is locked while pledged.
- Make the sale guard friendly and firm: a blocked sale explains the lien and the exact release action.
- Prove the loop settles once: one advance, one payoff, one release, one sale, one NAV bucket.
- Guided Farm: Money desk Stored grain section, status pills, Grain capital chore group, blocked-sale link.
- Manual: More tools → Finance/Markets, stored-lot pickers, read-only receipt/pledge fields, lender status.
- AI cockpit: Receipt book with lots, receipt ids, pledged value, advance, payoff state and a per-lot timeline.
- Whole-lot quantity default, read-only advance figures, in-dialog receipts at every step and a deal visible before commitment.

## Current UX support

Legend: yes = end to end; partial = data or generic form present but the player step is incomplete; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pledged lots with value and lien state | yes | yes | no | Lender shelf table with Receipt/Payoff/Lien columns (`finance-desk.tsx:314-348`) |
| Advance and receipted grain totals | yes | yes | no | Lender shelf header (`finance-desk.tsx:261-266`) |
| Enforcement / covenant check day | yes | yes | no | Badges and check-day line (`finance-desk.tsx:257-269`) |
| Collateral, borrowed, headroom, lien | yes | yes | no | Borrowing base panel (`finance-desk.tsx:1240-1333`) |
| Status chain on one lot card | no | no | no | Status is spread across table columns, not a step list |
| Record a receipt entry point | no | partial | no | No curated receipt action; engine `record_warehouse_receipt` is only an enabling tool |
| Receipt id, issue day, status, visual | no | no | no | No such fields in the lender slice (`observation.ts:1610-1621`) |
| Pledge preview with advance rate and sale lock | no | partial | no | "Pledge collateral" curated (`action-catalog.ts:1367-1373`), generic form only |
| Payoff / release actions | partial | partial | no | Payoff button per lot (`finance-desk.tsx:328-343`); curated `Release a lien` (`action-catalog.ts:1374-1382`) |
| Blocked sale names lien and release action | no | no | no | `grainSaleGate` has contract/PHI/traceability/moisture blocks only (`sale-estimate.ts:189-249`) |
| Lender status action | yes | yes | no | Status button wired to `lender.enablingTool` (`finance-desk.tsx:249-251`, `:270-279`) |
| In-dialog receipts and labelled numbers | partial | partial | no | Generic `ToolReceipt` stays open (`action-dialog.tsx:1043-1134`) |
| No raw lot id on player surfaces | no | no | no | `lot.lotId` in `font-mono` (`finance-desk.tsx:317`), enabling tools printed (`:1722-1727`) |
| AI replay of receipt → sale | no | no | partial | `pledge_collateral` → `market`; release/payoff fall to `other` (`decision-trace.ts:88`, `:94-103`) |

## Gaps

- **No record-receipt step.** The engine names `record_warehouse_receipt` as an enabling tool, but the action catalog has no curated "Record warehouse receipt" entry (`action-catalog.ts:1367-1391` covers pledge/release/payoff only), so a student must find it in the generic tool browser.
- **The chain is a table, not a card.** `LenderShelfCard` splits status into `Receipt`, `Payoff` and `Lien` columns (`finance-desk.tsx:299-326`); there is no single lot card that carries `In storage · Receipted · Pledged · Released` as ordered steps with one active state.
- **No receipt identity.** `pledgedLotView` publishes only `lotId`, `valueCents`, `warehouseReceipt`, `payoffReady` and `lienReleased` (`observation.ts:1610-1621`); there is no receipt id, issue day or status, so the prompt's receipt detail and copy button cannot exist.
- **No pledge consent sheet.** "Pledge collateral" opens a generic form (`action-catalog.ts:1367-1373`, `action-dialog.tsx:471-505`); the advance rate, eligible value, sale lock and release condition are not shown in one sentence before confirmation. `pledge_collateral` has field labels only (`action-fields.ts:973-977`).
- **The sale guard is missing.** `grainSaleGate` explicitly resolves contract/PHI/traceability/moisture and says contract terms are not published (`sale-estimate.ts:183-201`); there is no pledge/lien block, so a blocked sale cannot name the lender and the release action on the sale screen. `SaleGateBanner` is available (`sale-gate-banner.tsx:48-141`) but not wired here.
- **No release receipt.** The Pay off button opens an action (`finance-desk.tsx:328-343`) and the tool label exists, but there is no `Sell now` state on the lot card after release and no receipt naming payoff, remaining debt and cleared pledge.
- **Raw ids and tool names.** Lot ids are `font-mono` (`finance-desk.tsx:317`), obligations print `enablingTool` (`:1722-1727`) and the journal prints `entry.tool` raw (`journal-panel.tsx:533`).
- **No AI receipt book.** `pledge_collateral` maps to generic `market`, while `release_lien` and `pay_off_lien` fall to `other` (`decision-trace.ts:88`, `:94-103`).

## Proposed UX

- **Stored grain section (extend `FinanceDesk`, no new desk):** one card per stored lot named by crop, bin and quantity. A status step list shows `In storage → Receipted → Pledged → Released` as words with one active step; the generated receipt id sits in a details disclosure with a copy button, never in the title.
- **Record receipt sheet (reuse `ActionDialog`):** lot picker by name with bin and crop, quantity defaulting to the full lot, and an explicit note that recording a receipt changes no ownership and posts no cash. End in a stamped receipt on the lot card.
- **Pledge preview:** eligible value × 70% = advance in a plain sentence, interest if any, new headroom, and the warning "You cannot sell this grain until you pay off and release the lien." Confirm carries the amount, not a bare button. Advance figures are read-only.
- **Blocked-sale card (reuse `SaleGateBanner`):** add a `pledge` block to `grainSaleGate` that names the lien, the lender and the exact `Release lien` action; put the same card on the lot and on the sale wizard. Today the gate has no such block (`sale-estimate.ts:189-249`).
- **Payoff and release:** payoff sheet shows balance, cash source and cash after; release is a separate confirmed step that visibly returns `Sell now`. Each posts once and ends in a staying-open receipt with id, amount and new status (`action-dialog.tsx:1043-1134`).
- **NAV:** label the stored grain once and show the reconcile note when the asset is removed on sale (`finance-desk.tsx:1432-1469`).
- **Modes:** Guided Farm gets the step list and a level-3 advance beat; Manual gets the lender table with keyboard-fast payoff/release; AI cockpit gets a Receipt book timeline with `AI`/`Human` labels (`PlayScreen.tsx:485`).
- **Never:** a raw lot or receipt id as the only name, a sale before release, or an unvalued lot shown as $0 ("value pending").

## Data and server needs

- The lender slice already publishes pledged lots, receipted grain, advance, enforcement and covenant check day (`observation.ts:1623-1654`), and `pledgedLotView` carries the four booleans/values (`observation.ts:1610-1621`). Extend it with receipt id, issue day, status, eligible value, advance rate, payoff balance, interest and a structured sale-block reason.
- Publish a dry-run pledge preview with eligible value × rate = advance, headroom and the sale lock; the current preview only reports changed sections (`action-dialog.tsx:530-549`).
- Publish a structured sale-block reason with the enabling `Release lien` tool so `SaleGateBanner` can render it (`sale-estimate.ts:183-201`).
- Publish payoff and release receipts with amounts and the resulting lot status, plus a NAV treatment for stored vs pledged grain.
- Add a `receipt`/`credit` domain to `domainOfTool` (`decision-trace.ts:94-103`) and a typed receipt timeline to the run report.
- Privacy: lenders and lots are game entities; no personal data. Turn context is bounded to 40 rows / 64 keys (`observation.ts:301-303`).

## Accessibility

- The status chain is expressed as words and steps, not colour; a screen-reader progress list mirrors the step list (`sale-gate-banner.tsx:69-133` shows the ordered-block pattern).
- Receipt ids are short with a copy button and the full value on focus; money has separators, units and a sign where relevant.
- Keyboard path: lot → action → preview → confirm; focus trapped in each sheet and returned to the lot card.
- Reduced motion removes card transitions only; sound opt-in.
- 360 px: the lot card's status chain, pledge row and release receipt stack in one column with 44 px actions and no horizontal overflow; the receipt id wraps rather than truncating. Axe serious/critical clean on the lot and blocked-sale cards; the status step list, not badge colour, carries the accessible name.

## Player mental model and learnability

- **Prerequisites:** stored grain has value and a lender can take it as security.
- **Likely misconception:** a receipt is a sale. It changes no ownership and posts no cash; the lot keeps its identity through receipt, pledge and release. The table columns currently obscure this.
- **First success:** record a receipt on a stored lot, pledge it, see the advance, then release and sell.
- **Teaching order:** stored lot → receipt → pledge and advance → blocked sale → payoff and release → final sale.
- **Safe practice:** one small lot with a small advance makes the first full cycle cheap to repeat; the dry-run pledge preview confirms before the lien is created.

## Usability risks

- **Trying to sell before release** - prevention: `Pledged` badge and sale guard everywhere the lot appears; recovery: the blocked-sale card names the lien and offers `Release lien` or `Pledge another lot`.
- **Trust risk: confusing receipt status with sale status** - prevention: step pill reads `In storage`, `Receipted`, `Pledged` or `Released`, never "sold"; recovery: the detail shows the chain as steps.
- **Paying off without enough cash** - prevention: payoff sheet shows amount and cash after; recovery: the shortfall offers `Sell another lot` or the emergency microloan (`action-catalog.ts:1391` is a separate credit tool).
- **Disabled option with an invisible reason** - prevention: `Release lien` states the block (payoff unpaid, wrong pledge, pending settlement) beside the button, not only in `title` (`action-dock.tsx:57-92`); recovery: it links to `Pay off` or the existing receipt.
- **Double-counting NAV** - prevention: `Counts in NAV` once on the lot; recovery: reconcile note shows the asset removed on sale.
- **A missing lot value read as zero** - prevention: "value pending" copy and no pledge until valued; recovery: the receipt/appraisal action is offered.

## Emotional experience and pacing

- **Before:** the pleasant discovery that stored grain can unlock cash.
- **During:** step-by-step confidence as the lot card changes state.
- **After:** satisfaction at a clean release and sale.
- **Peak and ending:** the advance landing is the peak; the release receipt with `Sell now` is the ending.

## Juice and feedback moments

- **Receipt recorded** (level 2): a receipt id stamps onto the lot row; reduced motion: instant stamp; sound: paper, opt-in.
- **Advance posted** (level 3): the cash line lands separately from the pledge line; reduced motion: final lines; sound: none.
- **Blocked sale** (level 1): card explains the lien with the release button; reduced motion: same; sound: none — a decision surface stays quiet.
- **Release** (level 2): badge clears and the sale button visibly returns; reduced motion: instant state; sound: none.

## Open questions

- Do students distinguish receipt, pledge and sale after one cycle, or does it take two?
- Is the advance rate better taught as a sentence or a slider example?
- What is the right first lot size to make the chain feel worth it?

## Acceptance criteria

- [ ] A student can record a receipt, pledge, pay off, release and sell without JSON or a tool name.
- [ ] A student can explain the difference between storing, receipting, pledging and selling.
- [ ] The borrowing advance is shown before the pledge is confirmed.
- [ ] Every blocked sale names the lien and the release action; the sale reopens visibly after release.
- [ ] Payoff and release post once and NAV counts the stored grain once, removing it on sale.
- [ ] No raw tool name, JSON, lot id or receipt id appears as the only name on the lot card or blocked-sale card.
- [ ] Every number is bounded and unit-labelled (`bu`, `$`, `%`, day), quantity defaults to the lot and advance figures are read-only.
- [ ] The chain stays on one lot card with one status at a time and each step ends in a receipt.
- [ ] The AI cockpit can follow one lot from receipt to sale.
- [ ] At 360 px no horizontal overflow, 44 px targets, axe serious/critical clean, status is word + step.
- [ ] A test names the single advance/payoff/release posting and the blocked-sale enabling action.

## Core dependencies (out of scope)

- Receipt records, eligible collateral, advance rates and lien guards are engine-owned; the UI only presents published state.
- The receiver/warehouse entity and receipt identity must come from state, not a caller-invented id (`protocol.ts:1148-1161` types entity records).
- A structured sale-block reason with an enabling tool is needed for the blocked-sale card (`sale-estimate.ts:183-201` has no pledge block).
- Payoff and release remain engine-gated; the UI cannot bypass them.
- The NAV treatment of stored versus pledged grain must be readable from the scoring view; a dry-run pledge preview is an engine dependency.
