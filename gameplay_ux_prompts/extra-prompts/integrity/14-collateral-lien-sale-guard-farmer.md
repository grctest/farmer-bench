# Collateral lien sale guard farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/integrity/14-collateral-lien-sale-guard-farmer.md`. Focus: the Guided Farm / evidence-view experience of pledged assets refusing to sell and covenant remedies actually moving cash.

## Player fantasy

You are the operator who signed the lien. You want the market to refuse to sell what you pledged - and you want a covenant breach to show up in your cash, not just in a letter you can ignore. The lender's claim should be visible on the asset and honest in the ledger.

## Goals

- **Show the pledge:** every pledged asset with its lender, lien id, value and status.
- **Block the sale:** a sale attempt is stopped at the ticket with a release path, and no cash changes.
- **Detect the breach:** covenants are checked against live state and NAV during the season.
- **Move the cash:** a remedy debits cash and posts a balanced ledger entry, or it is a finding.
- **Show the fee:** any waiver fee or rate step-up is previewed and then receipted.
- **Prove a season:** a seeded year shows blocked sales and cash-moving remedies, or names the advisory path.

## Where it appears

- **Guided Farm / evidence view:** the Lender desk's Pledge card, the Market sale ticket, the Covenant card, and the Integrity desk's lender evidence.
- **Manual:** the lender forms with asset pickers and a read-only lien column - brief.
- **AI cockpit:** the job view's sale and covenant rows with their outcome - brief.

## Core loop

1. **Notice** the Pledge card: "Tractor T-4 pledged to First Bank - lien active".
2. **Choose** to sell it.
3. **Confirm** after the ticket preview: "This sale is blocked. Release the lien first."
4. **See** the block with the lien id and the release action - or breach a covenant and see the fee debit on the receipt.
5. **Plan** next: release the lien or cure the covenant, then retry.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open pledge list | Lender desk > Pledges | - | Assets with liens and status |
| Pledge an asset | Lender > Pledge | Asset, lender | Lien recorded against the asset |
| Attempt a sale | Market > Sell | Pledged asset | Blocked with the lien id and release path |
| Release a lien | Pledge card > Release | Lien | Asset becomes sellable again |
| Inspect covenants | Lender desk > Covenants | - | Threshold, current value and breach state |
| Cure or accept remedy | Covenant card > Remedy | Covenant | Fee preview, then debit and posting |
| Export lender evidence | Integrity desk > Lender evidence | Season | Pledge, sale and remedy table |
| Filter pledges | Pledge list | Status (active, released, unavailable), asset picker | A short list with counts per status |

## Screens and panels

- **Pledged asset list:** asset, lender, lien id, value and status of active or released.
- **Sale ticket:** item, price, and a blocked banner naming the lien before the sell button.
- **Covenant card:** covenant name, threshold, current value, and breached or healthy.
- **Remedy receipt:** fee, cash before and after, ledger posting id, and the waiver or rate change.
- **Breach timeline:** when the breach started, when it was checked and what it cost.
- **Empty state:** "No pledges yet. A loan with collateral will appear here."

## Feedback and consequences

- **Before commitment:** the sale ticket shows the lien block before the sell button; the remedy previews its fee.
- **After commitment:** "Sale blocked: Tractor T-4 is pledged. No cash changed." or the remedy receipt with its debit.
- **Warnings:** "Covenant breached: a remedy of $X will be debited at Night."
- **Never hide:** a pledge without a lien record, or a remedy that only emitted a notice.
- **Deal before commitment:** the remedy preview shows cash before, the fee and cash after, plus the posting it will create, before Accept is enabled.
- **Receipt:** the remedy receipt stays in the covenant card: fee, cash before and after, posting id and the waiver or rate change, until dismissed.

## Progression and unlocks

- **New player:** the pledge list after the first secured loan.
- **Mid game:** the sale block after the first attempt to sell a pledged asset.
- **Later:** the covenant card and the remedy receipt after the first breach.

## Failure and recovery

- "This asset is pledged. Release the lien to sell it." -> the release action is on the card.
- "The covenant remedy was recorded but cash did not change." -> that is a finding; keep the receipt.
- "Lien status is unavailable." -> shown as "unavailable", never "clear".
- No sale occurs on a blocked attempt, and the asset stays in the barn.

## Workers and automation

None directly. The Night path may apply a remedy, and its receipt is always inspectable with the posting id.

## Accessibility and comfort

- Lien ids are copyable; the lender name is shown beside the id.
- Blocked, active and released are icon + word, never colour alone.
- Money on the receipt is tabular with a sign and the cash account named.
- The pledge table is keyboard navigable; the blocked ticket returns focus to the asset.
- Reduced motion: the block stamp is static; sound is opt-in.
- Names match visible content: the sell control reads "Sell Tractor T-4 - blocked" and the release action reads "Release lien L-104", never an icon alone.
- 360 px: the pledge table becomes one card per asset with the lien id wrapping under the lender, no horizontal scroll; Release and Accept are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a pledge gives a lender a claim on an asset.
- **Likely misconception:** I own it, so I can sell it. The ticket blocks the sale and names the lien.
- **First success:** seeing a sale blocked and the release path offered.
- **Teaching order:** pledge -> blocked sale -> release -> covenant -> remedy.
- **Safe practice:** the pledge and breach probes run on a practice loan.

## Usability risks

- **A pledged asset sells anyway** - prevention: the block happens at the ticket; recovery: report the sale.
- **A remedy is a notice only** - prevention: the receipt shows the cash delta and posting id; recovery: file the finding.
- **A lien release is forgotten** - prevention: status on the asset card and the market row; recovery: release from the card.
- **Trust risk:** a "blocked" banner with no enforcement - prevention: the attempt shows no cash changed; recovery: compare cash before and after.
- **The sell control is disabled with no visible lien** - prevention: the blocked banner sits above the button with the lien id; recovery: Release on the same ticket.
- **A missing lien status reads as clear** - prevention: "unavailable" shown beside the asset, never a blank; recovery: re-open the pledge card.

## Emotional experience and pacing

- **Before:** obliged - the lien is a promise you made.
- **During:** careful, because a sale or a fee is real money.
- **After:** clear when the block holds and the remedy is receipted.
- **Peak and ending:** the peak is the blocked sale or the first remedy debit; the ending is a reconciled lender card.

## Juice and feedback moments

- **Sale blocked** (level 1): a firm stamp on the ticket; reduced motion: same; sound: none.
- **Covenant remedy posted** (level 2): the receipt settles with the debit; reduced motion: static; sound: one low note, opt-in.
- **All pledges released** (level 3): the pledge card clears; reduced motion: static; sound: quiet completion, opt-in.

## Open questions

- Should a breach debit automatically, or require the player to accept the remedy?
- How much covenant detail do students need?
- Should a pledged asset show its lien on the market card as well as the lender desk?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A pledged asset cannot be sold without a lien release.
- [ ] A covenant breach is detected from live state.
- [ ] A remedy changes cash and posts a ledger entry.
- [ ] The blocked sale and the remedy both stay inspectable.
- [ ] An unavailable lien status is never shown as "clear".
- [ ] The sale ticket shows the lien id and release path before the sell control, and the attempt moves no cash.
- [ ] The remedy preview shows cash before, fee and cash after before it is accepted.
- [ ] The remedy receipt names the ledger posting id, and a notice-only remedy is a finding.
- [ ] The pledge list shows lender and lien id together for every pledged asset, with a status word.
- [ ] A test would fail if a pledged asset sold without a release.

## Core dependencies (out of scope)

- Lender pledges, covenant checks and remedies are engine authority; the UI displays the lien state and the posting.
- The market's sale handler owns the block; the ticket shows the refusal rather than re-implementing it.
- If a lien or remedy amount is not published, the card keeps an honest unavailable state.
