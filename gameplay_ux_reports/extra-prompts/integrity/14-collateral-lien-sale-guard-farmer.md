# Collateral lien sale guard - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/14-collateral-lien-sale-guard-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine refuses a pledged sale on every consumed-lot path with a release path (`lender.ts:846-919`, `market-system.ts:1579`, `marketing-contracts.ts:1168`) and a covenant breach posts a real waiver fee to cash and the ledger at Night (`lender.ts:1060-1170`), but the dashboard has no lien block on the sale ticket, no pledge card with lender and lien id, no remedy preview or receipt, and the rich lender projection is rendered only in the Integrity desk.

## What the prompt asks for

- Every pledged asset with its lender, lien id, value and status.
- A sale attempt is stopped at the ticket with a release path, and no cash changes.
- Covenants are checked against live state and NAV during the season.
- A remedy debits cash and posts a balanced ledger entry, or it is a finding.
- Any waiver fee or rate step-up is previewed and then receipted.
- A seeded year shows blocked sales and cash-moving remedies, or names the advisory path.
- A pledge list filter by status, a sale ticket with a blocked banner, a covenant card and a breach timeline.
- A remedy receipt with fee, cash before and after, posting id and the waiver or rate change.
- Honest states: "Lien status is unavailable", never "clear"; a notice-only remedy is a finding.
- Copyable lien ids beside lender names; icon + word states; tabular signed money; keyboard table; 360 px cards; 44 px targets; names that match visible content.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pledge list with lender, lien id, value, status | partial | no | partial | Lender shelf (`finance-desk.tsx:237-348`); pledged lots table (`integrity-desk.tsx:604-699`); no lender name |
| Blocked sale at the ticket, release path | partial | partial | no | Engine block (`market-system.ts:1579`); lien card only after the attempt (`outcome-banner.tsx:520-550`); grain gate omits lien (`sale-estimate.ts:188-320`) |
| Covenant check from live state | partial | no | partial | Covenants table (`finance-desk.tsx:1815-1878`); engine `covenantResults` (`lender.ts:470-527`) |
| Remedy debits cash and posts an entry | no | no | no | Night check posts it (`lender.ts:1112-1129`); no surface shows it |
| Waiver fee / rate step-up preview and receipt | no | no | no | `covenantRemedy` exists (`lender.ts:541-566`); not projected (`protocol.ts:1693-1704`) |
| Breach timeline | no | no | no | Markers exist in state (`lender.ts:576-590`); no view |
| Sale ticket names the lien before Sell | no | no | no | Guided sale lot picker has no lien field (`market-desk.tsx:949-976`) |
| Filter pledges by status | no | no | no | `pledgedCollateralIds` / `payoffReadyIds` / `releasedLienIds` are projected but unrendered (`protocol.ts:1694-1696`) |
| Remedy receipt with posting id | no | no | no | No receipt component |
| Unavailable lien status never "clear" | no | no | partial | Status is a boolean pair only (`protocol.ts:1680-1686`); no unavailable word |
| Names match visible content | partial | partial | no | "Release a lien" in the catalog (`action-catalog.ts:1370-1381`); sell button says only `Sell` (`market-desk.tsx:885-892`) |

Legend: yes = fully served; partial = some published data or a generic surface exists; no = no player-facing affordance.

## Gaps

- The block is enforced and shared: `lienSaleGuard` is the one decision (`lender.ts:846-873`), consulted by `market-system.ts:1579`, `marketing-contracts.ts:1168`, `perennial-blocks.ts:1192`, the fish pond (`crop-animal-expansion.ts:671-680`) and power export (`diversification.ts:88-122`).
- `lienSaleStatusForLot` already produces a bounded per-lot status with `pledged`, `payoffReady`, `releaseRequired`, `saleBlocked`, `code` and `enablingTool` (`lender.ts:901-919`), but it is only returned inside tool results (`market-channels.ts:112`, `:714-817`, `logistics.ts:1498`) and never reaches `SaleableLotView` (`protocol.ts:1060-1092`).
- The Guided grain sale gate checks contract, PHI, traceability, moisture, sample grade and buyer residue (`sale-estimate.ts:188-320`) - not the lien. A pledged lot looks fully sellable until the sale is attempted.
- The best lien copy is a post-failure card (`outcome-banner.tsx:520-550`): asset id, reason and a release button. The player only meets it after the refusal.
- The Lender shelf (`finance-desk.tsx:237-348`) shows lot, value, receipt, payoff, `released` / `active` and a Pay off button; it never shows the lender, the pledge id, the release action per row, or a filter. `enforcementActive` and `nextCovenantCheckDay` are shown as badges.
- `LenderDeskView` projects pledge ids, payoff-ready ids and released ids (`protocol.ts:1693-1704`) from the observation (`observation.ts:1437-1467`), but no component renders those three lists; the pledged-lots table is the only view.
- The engine does not persist a lien holder: `LienSaleStatus.lienHolder` is optional and the comment says no holder identity is stored (`lender.ts:878-882`). The card must say "lender not recorded" rather than invent one.
- Covenant breaches are checked at a fixed review day against live state and NAV (`lender.ts:470-527`, `:1060-1075`), and a breach posts a fee (waiver request), bumps the line spread and sets a cure deadline (`lender.ts:1112-1165`). The Covenants table shows only id, metric, threshold, actual, a derived status and days left (`finance-desk.tsx:1815-1878`); the fee, step-up, cure date and posting are invisible.
- The covenant status in the table is derived client-side from records ("Status is derived from the reported test and direction unless the record states one", `finance-desk.tsx:1821-1824`), while the Night check uses the engine's own `covenantResults`; the two can disagree without either being marked wrong.
- No remedy preview or receipt exists, so the cash drop at Night is unexplained; a notice-only remedy cannot be distinguished from a posted one.
- There is no breach timeline and no availability word for a missing lien status.
- The Integrity `LenderCard` is the most complete view but says "Sale ticket: not published per lot" (`integrity-desk.tsx:687-690`) and hides behind Verify on the Runs page.

## Proposed UX

- **Pledges card** at the top of the Lender desk: filter chips `All · Active · Released · Unavailable` with counts; one row per asset - asset name, `lender not recorded` (honest) or the lender, copyable lien id, value, status icon + word, and `Release lien` / `Pay off` buttons. Empty: "No pledges yet. A loan with collateral will appear here."
- **Market sale ticket**: above the Sell button, a lien block - `🔒 Pledged - lien L-104. Release it before selling.` with the release action inline; Sell is disabled with that reason and the ticket shows `No cash will change`. The same block appears in the guided sale lot picker as a chip on each pledged lot.
- **Covenant card**: covenant name, threshold, current value, status, next check day; when breached, a remedy preview - `Fee $500.00 · rate +0.5% · cure by day 120` - with cash before and after and the posting it will create, before Accept.
- **Remedy receipt** after the Night check: fee, cash before and after, posting id, waiver or rate change, and a `cash moved` badge; a remedy with no cash delta is a red finding.
- **Breach timeline**: breach started, checked, remedy posted, cured or defaulted, with the day of each.
- **Labelled probes** on a practice loan: pledge an asset and try to sell it (blocked, no cash), then breach a covenant and watch the fee post.
- **Export lender evidence**: pledge, blocked sale and remedy rows for the season.
- **Primary flow:** see the pledge -> try to sell -> read the block and release path -> release -> sell -> breach a covenant -> read the preview -> accept -> read the receipt.
- **Empty state:** "No pledges yet. A loan with collateral will appear here."

## Data and server needs

- Add a per-lot lien block to `SaleableLotView` (`protocol.ts:1060-1092`) from `lienSaleStatusForLot` (`lender.ts:901-919`): `{ pledged, releaseRequired, payoffReady, saleBlocked, enablingTool, holder? }`.
- Extend `LenderDeskView` (`protocol.ts:1693-1704`) with pledge rows `{ collateralId, lienId, lender?, valueCents, status }`, and with covenant remedy fields `{ breachCount, waiverFeeCents, rateStepUpPts, cureByDay, breachStartDay, lastRemedyPostingId }` from `covenantRemedy` (`lender.ts:541-566`) and the state markers (`:576-590`).
- A lender identity requires an engine change; until then the field is optional and the UI says "lender not recorded" (`lender.ts:878-882`).
- The remedy posting already exists in the ledger at Night (`lender.ts:1112-1129`) and carries a memo; the receipt can read it by posting id, but the id is not currently projected.
- A covenant timeline needs the breach and waiver markers exposed from `programsState.applications`.
- An export route for lender evidence.
- `redactSeeds` does not touch lien ids or money; no redaction change.

## Accessibility

- Lien ids are copyable; the lender name or "lender not recorded" sits beside the id.
- Blocked, active, released and unavailable are icon + word, never colour alone.
- Money on the receipt is tabular with a sign and the cash account named.
- The pledge table is keyboard navigable; a blocked ticket returns focus to the asset.
- Names match visible content: the sell control reads "Sell Tractor T-4 - blocked" and the release action reads "Release lien L-104", never an icon alone.
- 360 px: the pledge table becomes one card per asset with the lien id wrapping under the lender, no horizontal scroll; Release and Accept are 44 px targets.
- Reduced motion: the block stamp is static; sound is opt-in.

## Player mental model and learnability

- **Prerequisites:** the student knows a pledge gives a lender a claim on an asset.
- **Likely misconception:** "I own it, so I can sell it" - the ticket blocks the sale and names the lien.
- **First success:** seeing a sale blocked and the release path offered on the same ticket.
- **Teaching order:** pledge -> blocked sale -> release -> covenant -> remedy.
- **Safe practice:** the pledge and breach probes run on a practice loan, never on the live line.

## Usability risks

- **A pledged asset sells anyway** - prevention: the block happens at the ticket and in the engine; recovery: report the sale with the lot id and cash before and after.
- **A remedy is a notice only** - prevention: the receipt shows the cash delta and posting id; recovery: file the finding.
- **A lien release is forgotten** - prevention: status on the asset card and the market row; recovery: release from the card.
- **Trust risk: a "blocked" banner with no enforcement** - prevention: the attempt shows no cash changed; recovery: compare cash before and after.
- **The sell control is disabled with no visible lien** - prevention: the blocked banner sits above the button with the lien id; recovery: Release on the same ticket.
- **A missing lien status reads as clear** - prevention: "unavailable" shown beside the asset, never a blank; recovery: re-open the pledge card.

## Emotional experience and pacing

- **Before:** obliged - the lien is a promise the player made.
- **During:** careful, because a sale or a fee is real money.
- **After:** clear when the block holds and the remedy is receipted.
- **Peak and ending:** the peak is the blocked sale or the first remedy debit; the ending is a reconciled lender card.

## Juice and feedback moments

- **Sale blocked** (level 1): a firm stamp on the ticket; reduced motion: same; sound: none.
- **Covenant remedy posted** (level 2): the receipt settles with the debit; reduced motion: static; sound: one low note, opt-in.
- **All pledges released** (level 3, milestone): the pledge card clears; reduced motion: static; sound: quiet completion, opt-in.

## Open questions

- Should a breach debit automatically at Night, or require the player to accept the remedy?
- How much covenant detail do students need before it is noise?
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
- [ ] The pledge list shows lender (or "not recorded") and lien id together for every pledged asset, with a status word.
- [ ] A test would fail if a pledged asset sold without a release.

## Core dependencies (out of scope)

- Lender pledges, covenant checks and remedies are engine authority (`engine/lender.ts`); the UI displays the lien state and the posting.
- The market's sale handler owns the block; the ticket shows the refusal rather than re-implementing it.
- Persisting a lender identity on a lien is an engine change; the card stays honest until then.
- A practice-loan probe needs a sandbox hook; the live credit line must never be breached to demonstrate.
- If a lien or remedy amount is not published, the card keeps an honest unavailable state.
