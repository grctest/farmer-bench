# Collateral lien sale guard farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/integrity/14-collateral-lien-sale-guard-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine refuses pledged sales with a release path and a breach posts a real waiver fee to cash and the ledger, and the finance desk shows collateral ratios and a covenant table, but there is no pledge card with lender and lien id, no sale-ticket block surface, no remedy receipt, and the rich lender observation is projected but never rendered.

## What the prompt asks for

- Every pledged asset with its lender, lien id, value and status.
- A sale attempt stopped at the ticket with a release path, and no cash changed.
- Covenants checked against live state and NAV during the season.
- A remedy that debits cash and posts a balanced ledger entry - or is a finding.
- Any waiver fee or rate step-up previewed, then receipted.
- A seeded year showing blocked sales and cash-moving remedies, or the advisory path named.
- A pledge list, a blocked sale ticket, a covenant card, a remedy receipt and a breach timeline.
- Lien status shown as "unavailable" when unknown, never "clear".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pledge list with lender, lien id, value, status | no | partial | no | Finance desk Collateral table shows asset/value/lien/ratio only (`finance-desk.tsx:1171-1246`) |
| Pledge data projected | no | no | no | `LenderObservation.pledgedLots` has lot, value, receipt, payoff and release (`observe.ts:3101-3120`, `3271-3310`), but `lender` is an untyped bounded slice (`protocol.ts:952`) and no desk renders it |
| Sale blocked at the ticket | yes (engine) | yes (engine) | yes (engine) | `lienSaleGuard` (`lender.ts:846-873`), `lienSaleStatusForLot` (`901-922`), sale outlets call it (`market-system.ts:1567`, `markets.ts:203`) |
| Block explained with lien id and release path | no | partial | no | `SALE_REQUIRES_LIEN_RELEASE` is a held code (`outcome-banner.tsx:20-28`) with no plain text in `language.ts:3-30`; alerts map it to `release_lien` (`observe-alerts.ts:3829`) |
| Covenant detection from live state | yes (engine) | yes (engine) | yes (engine) | `covenantResults` (`lender.ts:470-527`); `get_lender_status` returns engine verdicts (`finance.ts:1379-1540`) |
| Covenant shown to the player | no | partial | no | Finance desk derives its own status from records (`finance-plan.ts:320-355`; `finance-desk.tsx:1248-1311`) |
| Remedy moves cash and posts entry | yes (engine) | yes (engine) | yes (engine) | Waiver fee posted debit professional fees / credit cash and spread step-up (`lender.ts:1112-1160`) |
| Remedy receipt shown | no | no | no | No component shows fee, cash before/after or posting id |
| Waiver fee / rate step-up previewed | no | no | no | `CovenantRemedy` fields (`lender.ts:529-556`) are never rendered |
| Breach timeline | no | no | no | No surface |
| Seeded-year proof / export | no | no | no | No lender evidence export |
| Lien unavailable shown honestly | no | partial | no | Missing values render "not reported" (`finance-desk.tsx:1212-1220`, `652-655`) but no "unavailable" status for the lien itself |
| Empty state | no | partial | no | "No collateral or lien records reported." (`finance-desk.tsx:1173-1176`) |

Legend: yes = fully supported today; partial = some evidence or engine backing but no complete player-facing path; no = nothing in the dashboard.

## Gaps

- The engine guard is genuinely shared: `lienSaleDecision` is used by both the guard and the lot query (`lender.ts:853-873`), `lienSaleStatusForLot` exposes pledged, payoffReady, releaseRequired and the enabling tool (`875-922`), and multiple sale outlets call it (`market-system.ts:1567`; `perennial-blocks.ts:1194`; `machinery-auction.ts:190`). The lot badge and the refusal agree by construction.
- But the player-facing words stop at a generic held banner. `OutcomeBanner` classifies the code as held (`outcome-banner.tsx:20-28`), and `explainCode` falls through to "Sale requires lien release." (`language.ts:32-38`) - no lien id, no asset, no next step button, because `enablingTool` is not part of the summary payload for this code path (the alert mapping at `observe-alerts.ts:3829` is the only place that knows `release_lien`).
- The rich lender projection is dead on arrival: `lenderObservation` computes pledged ids, payoff-ready ids, released ids, per-lot value and warehouse receipt, borrowing base and enforcement (`observe.ts:3271-3310`), then `buildDesks` stores it as a bounded unknown (`observation.ts:626-640`) typed only as `lender?: unknown` (`protocol.ts:952`). Nothing in `components/game/` reads it.
- The finance desk's Collateral table is record-derived and has no lender, lien id, pledge status or release state (`finance-desk.tsx:1171-1246`); the borrowing-base card shows one lien badge for the whole farm (`650-670`), not per asset.
- The desk's covenant table is a second, independent derivation from record fields (`finance-plan.ts:320-355`) and can disagree with the engine's `covenantResults` (`lender.ts:470-527`) that `get_lender_status` reports. A player sees the guess, not the verdict.
- The remedy is invisible even though it is real money: the breach handler posts the waiver fee, updates cash from the ledger and raises the spread (`lender.ts:1112-1160`), then emits a notice with the fee and cure day (`1163`). The finance desk has no receipt, no breach timeline and no fee preview.
- `get_lender_status` already returns pledged collateral with `lienRelease`, `lienPayoff` and `pledged`, the covenant results and the lender identity (`finance.ts:1530-1540`, `1470-1520`), so a pledge card could be built without new engine work - it is simply not called by any desk.
- The Guided catalog has a Pledge collateral action (`action-catalog.ts:929-934`) but no Release lien or Pay off lien action, so the release path exists only in Manual's tool list (`finance-credit.ts:895`, `995`).
- The glossary teaches the nouns - collateral (`glossary.ts:239-245`), covenant (`246-250`), warehouse receipt (`327-331`), lien (`331-337`) - but nothing connects them to a live asset.

## Proposed UX

- **Pledge card** in the Lender section of the Finance desk: one row per pledged asset with asset name, lender, lien id (monospace, copyable), value, and an active or released word. Released rows stay visible, muted, so the history is legible.
- **Sale ticket block**: on a sell action for a pledged lot, the preview shows a banner before the Sell button - "Tractor T-4 is pledged to First Bank (lien LN-0042). Release the lien first." - with a Release lien button and a disabled Sell that explains itself. No cash figure changes.
- **Covenant card**: name, threshold, engine actual, and a breach, watch or healthy word from `covenantResults`, with a footnote when the desk's derived status differs from the engine verdict.
- **Remedy receipt**: fee, cash before and after, posting id, and the waiver or rate step-up, shown after a breach remedy and reachable from the breach row.
- **Breach timeline**: when the breach started, when it was checked, what it cost, and the cure date.
- **Primary flow:** notice a pledge -> try to sell it -> read the block -> release (or pay off) the lien -> retry the sale -> breach a covenant and read the receipt.
- **Probe** (practice loan): a labelled test that shows a blocked sale and a remedy debit without touching the live farm.
- **Unavailable**: when the lien state is unknown, the row says "lien status unavailable" in its own shape - never "clear".
- **Empty state:** "No pledges yet. A loan with collateral will appear here."

## Data and server needs

- A typed `lender` desk view in `protocol.ts` rather than `unknown` (`protocol.ts:952`), exposing the existing `LenderObservation` fields (`observe.ts:3101-3120`).
- The finance desk should call `get_lender_status` (or render the observation) so engine covenant verdicts, pledged collateral and lender identity reach the screen (`finance.ts:1379-1540`).
- A sale-preview response carrying the lien block: lot id, lien holder or "holder not recorded", lien id, and the enabling tool from `lienSaleStatusForLot` (`lender.ts:901-922`).
- A remedy receipt on the breach notice: fee cents, cash before/after, posting id and spread step-up from the posting at `lender.ts:1112-1160`.
- The Guided catalog needs Release lien and Pay off lien actions beside Pledge collateral (`action-catalog.ts:929-934`; tools at `finance-credit.ts:895`, `995`).
- A lender evidence export table (pledges, blocked sales, remedies); the run report pattern exists (`evidence-card.tsx:115-131`).

## Accessibility

- Lien ids are copyable and the lender name sits beside the id, so the id is never the only identifier.
- Blocked, active and released are icon + word, never colour alone.
- Money on the receipt is tabular with a sign and the cash account named.
- The pledge table is keyboard navigable; a blocked sale returns focus to the asset row.
- Reduced motion: the block stamp is static; sound is opt-in.
- The blocked banner is announced with `role="status"` and names the asset in its accessible text.

## Player mental model and learnability

- **Prerequisites:** the student knows a pledge gives a lender a claim on an asset.
- **Likely misconception:** "I own it, so I can sell it." The ticket blocks the sale and names the lien before the Sell button.
- **First success:** seeing a sale blocked and the release path offered in the same place.
- **Teaching order:** pledge -> blocked sale -> release -> covenant -> remedy.
- **Safe practice:** the pledge and breach probes run on a practice loan, never the live books.

## Usability risks

- **A pledged asset sells anyway** - prevention: the block happens at the ticket with the lien named; recovery: report the sale and compare cash before and after.
- **A remedy is a notice only** - prevention: the receipt shows the cash delta and posting id; recovery: file the finding.
- **A lien release is forgotten** - prevention: status on the asset card and the market row; recovery: release from the card.
- **Trust risk: a "blocked" banner with no enforcement** - prevention: the attempt proves no cash changed; recovery: compare cash before and after.

## Emotional experience and pacing

- **Before:** obliged - the lien is a promise you made.
- **During:** careful, because a sale or a fee is real money.
- **After:** clear when the block holds and the remedy is receipted.
- **Peak and ending:** the peak is the blocked sale or the first remedy debit; the ending is a reconciled lender card. Remove the feeling that a lien is a hidden trap.

## Juice and feedback moments

- **Sale blocked** (level 1): a firm static stamp on the ticket with the lien id; reduced motion: same; sound: none.
- **Covenant remedy posted** (level 2): the receipt settles with the debit and posting id; reduced motion: static; sound: one low note, opt-in.
- **All pledges released** (level 3, milestone): the pledge card clears to released rows; reduced motion: static; sound: quiet completion, opt-in.

## Open questions

- Should a breach debit automatically, or require the player to accept the remedy?
- How much covenant detail do students need before the table becomes noise?
- Should a pledged asset show its lien on the market card as well as the lender desk?
- Is the lender a character with a name and a face, or an institution with a statement?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A pledged asset cannot be sold without a lien release.
- [ ] A covenant breach is detected from live state.
- [ ] A remedy changes cash and posts a ledger entry.
- [ ] The blocked sale and the remedy both stay inspectable.
- [ ] An unavailable lien status is never shown as "clear".

## Core dependencies (out of scope)

- Lender pledges, covenant checks and remedies are engine authority (`lender.ts:470-556`, `846-964`, `1112-1160`); the UI displays the lien state and the posting.
- The market's sale handler owns the block; the ticket shows the refusal rather than re-implementing it.
- If a lien or remedy amount is not published, the card keeps an honest unavailable state.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The engine guard is genuinely shared: `lienSaleDecision` is used by both the guard and the lot query (`lender.ts:853-873`), `lienSaleStatusForLot` exposes pledged, payoffReady, releaseRequired and the enabling tool (`875-922`), and multiple sale outlets call it (`market-system.ts:1567`; `perennial-blocks.ts:1194`; `machinery-auction.ts:190`). The lot badge and the refusal agree by construction.
  - But the player-facing words stop at a generic held banner. `OutcomeBanner` classifies the code as held (`outcome-banner.tsx:20-28`), and `explainCode` falls through to "Sale requires lien release." (`language.ts:32-38`) - no lien id, no asset, no next step button, because `enablingTool` is not part of the summary payload for this code path (the alert mapping at `observe-alerts.ts:3829` is the only place that knows `release_lien`).
  - The rich lender projection is dead on arrival: `lenderObservation` computes pledged ids, payoff-ready ids, released ids, per-lot value and warehouse receipt, borrowing base and enforcement (`observe.ts:3271-3310`), then `buildDesks` stores it as a bounded unknown (`observation.ts:626-640`) typed only as `lender?: unknown` (`protocol.ts:952`). Nothing in `components/game/` reads it.
  - The finance desk's Collateral table is record-derived and has no lender, lien id, pledge status or release state (`finance-desk.tsx:1171-1246`); the borrowing-base card shows one lien badge for the whole farm (`650-670`), not per asset.
  - The desk's covenant table is a second, independent derivation from record fields (`finance-plan.ts:320-355`) and can disagree with the engine's `covenantResults` (`lender.ts:470-527`) that `get_lender_status` reports. A player sees the guess, not the verdict.
  - The remedy is invisible even though it is real money: the breach handler posts the waiver fee, updates cash from the ledger and raises the spread (`lender.ts:1112-1160`), then emits a notice with the fee and cure day (`1163`). The finance desk has no receipt, no breach timeline and no fee preview.
  - `get_lender_status` already returns pledged collateral with `lienRelease`, `lienPayoff` and `pledged`, the covenant results and the lender identity (`finance.ts:1530-1540`, `1470-1520`), so a pledge card could be built without new engine work - it is simply not called by any desk.
  - The Guided catalog has a Pledge collateral action (`action-catalog.ts:929-934`) but no Release lien or Pay off lien action, so the release path exists only in Manual's tool list (`finance-credit.ts:895`, `995`).
  - The glossary teaches the nouns - collateral (`glossary.ts:239-245`), covenant (`246-250`), warehouse receipt (`327-331`), lien (`331-337`) - but nothing connects them to a live asset.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
