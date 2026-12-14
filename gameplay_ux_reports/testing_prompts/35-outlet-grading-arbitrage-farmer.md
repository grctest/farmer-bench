# Outlet grading arbitrage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/35-outlet-grading-arbitrage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine grades a persisted lot identically and applies the same hold, unit and refusal truth at every outlet, and the lot table shows grade, moisture, PHI and the engine net quote; but the sell flow compares no outlets, has no hold banner across outlet chips, no unit-mismatch card and no parity finding surface.

## What the prompt asks for

- Grade a persisted lot identically at every outlet before channel-specific docks.
- Apply moisture shrink and discounts at every outlet, not just the elevator.
- Block every outlet equally while a residue or withdrawal hold is active.
- Refuse a lot whose unit - root-weight or bunch - the outlet does not accept.
- Make the best price come from true quality and channel economics, never a missing gate.
- Record each outlet attempt as consistent or inconsistent, so a defect premium is a finding.
- Sell flow with a lot card, the four outlet chips, an outlet comparison table, a hold banner and a sale receipt.
- Lot card: crop, grade, moisture percent, unit (t, bu, bunch), residue hold and days remaining.
- Outlet comparison table: one column per outlet with grade, moisture and shrink, channel fee and net; rows sort by net.
- Parity ribbon above the table: "Same lot, same grade. Channels differ by fees and unit, not by grade."
- Hold banner spanning all four outlet chips and naming the hold end day.
- Unit mismatch card: "The florist buys bunches; this lot is in root-weight tonnes."
- Empty state: "No saleable lots. Harvest a crop or clear a hold first."
- Warnings: "This lot is under a hold until day N"; "This outlet does not buy this unit".
- Every refusal keeps the lot and quantity; nothing is loaded or lost.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Same grade at every outlet before channel docks | partial | partial | partial | Shared gate `lotGradeHoldQuarantineBlock` (`food-safety.ts:545-592`) and pricing inputs (`market-sale-paths.ts:182-240`); the lot view carries one grade (`protocol.ts:647-677`) |
| Moisture shrink and discount at every outlet | partial | partial | partial | `lotQualityPricingInputs` passes moisture (`market-sale-paths.ts:182-240`); `settledLotPriceCents` is the shared authority (`grade-discounts.ts:474+`); the UI shows moisture only (`market-depth.tsx:149`) |
| Hold blocks every outlet equally | partial | partial | partial | `lotHoldActive` (`food-safety.ts:473-485`); PHI text on the lot (`market-depth.tsx:123-125`); withdrawal sentences (`language.ts:25-26`); no hold banner |
| Unit mismatch refused before sale | partial | partial | partial | `bushelOnlyLotBlock` and stable codes (`market-sale-paths.ts:262-330`); no UI check before the sale form |
| Best net from quality and channel economics, not a missing gate | partial | partial | partial | Shared outlet truth exists; no comparison surface to judge it |
| Outlet attempt recorded consistent or inconsistent | no | no | no | No probe or parity ledger exists |
| Sell flow with lot card and outlet chips | partial | partial | partial | Saleable lots table (`market-depth.tsx:52-215`); channel buttons in the wizard (`grain-sale-wizard.tsx:35-39, 127-150`) |
| Outlet comparison table | no | no | no | Only a buyer comparison by standing (`lot-quality.ts:321-344`; `market-depth.tsx:284-320`) |
| Parity ribbon | no | no | no | No copy or component |
| Hold banner spanning chips with end day | no | no | no | Holds appear as a code or a small PHI label |
| Unit mismatch card | no | no | no | The unit is a table cell (`market-depth.tsx:116-117`); outlets are not disabled by unit |
| Empty state | partial | n/a | n/a | "No saleable lots in storage." (`market-depth.tsx:75-76`); no outlet table to be empty |
| Warnings for hold and unit | partial | partial | partial | Only after a refusal, through the outcome banner (`outcome-banner.tsx:179-236`) |
| Ticket with the same grade line and itemized fees | partial | partial | partial | `SettlementTicketBoard` exists (`market-depth.tsx:397-457`) but the Market desk passes no settlement details (`market-desk.tsx:705-710`); the action preview shows a ticket (`action-dialog.tsx:264-289`) |

Legend: yes = fully served today; partial = some of it is visible or doable, but not the whole requirement; no = nothing in the dashboard serves it.

## Gaps

- The lot view carries one blended quote, not one per outlet: `SaleableLotView` has `netQuoteCentsPerUnit`, `spotQuoteCentsPerUnit`, grade discount, moisture discount and buyer multiplier (`protocol.ts:647-677`), but no outlet rows.
- The sell wizard chooses a channel and then shows a single settlement estimate for the lot (`grain-sale-wizard.tsx:31-53, 71-87`); there is no side-by-side comparison and no reason per difference.
- No hold banner exists: an active residue hold is only visible as a PHI label on the grade cell (`market-depth.tsx:123-125`) or as a refusal code after the attempt; `lotHoldActive` (`food-safety.ts:473-485`) is not projected as a dated hold.
- Unit mismatch is discovered after choosing an outlet: the engine has stable codes (`market-sale-paths.ts:262-330`) but the outlet chips do not disable for a wrong unit and no conversion is offered in place.
- There is no parity ribbon or parity finding: nothing tells the player that all four outlets share a grade line, and an outlet paying a premium for the same defect would not be flagged.
- Buyer comparison compares counterparties by standing multiplier (`lot-quality.ts:321-344`), not outlets by channel economics, so "why one pays more" is not answered.
- The Market desk never passes `settlementDetails` into `MarketingSignals` (`market-desk.tsx:705-710`), so the itemized ticket board is dead code on that surface even though the component exists (`market-depth.tsx:397-457`).
- No probe ledger records each outlet attempt as consistent or inconsistent.
- The empty state exists for lots but the outlet comparison has no empty state of its own.
- The glossary explains Dockage and Shrink (`glossary.ts:106-119`) but not "outlet" or "parity".

## Proposed UX

- **Lot card** in the Market desk: crop, grade (letter plus words), moisture percent, unit, any residue hold with days remaining, and the shared grade basis line. A "Shop this lot" button opens the outlet comparison.
- **Outlet comparison table**: one row per outlet (Elevator, Direct buyer, Florist, Processing) with grade, moisture shrink, channel fee, freight or handling and net per unit; rows sort by net with the best honest net highlighted and a "why" column naming the fee that decides it. A row the outlet cannot serve shows "does not buy this unit" instead of a net.
- **Parity ribbon** above the table: "Same lot, same grade. Channels differ by fees and unit, not by grade." It stays visible while sorting.
- **Hold banner** spanning all four outlet chips: "Residue hold until day N - no outlet can accept this lot", with a "Clear the hold" link to the clearing action; each chip is disabled and labelled with the reason.
- **Unit mismatch card**: "The florist buys bunches; this lot is in root-weight tonnes", with a Convert button offering only engine-supported conversions, or "Choose another outlet".
- **Sale receipt**: the settled ticket with the same grade line across outlets and the channel fee itemized, plus the outlet that priced it.
- **Parity probe** (collapsed ledger): each outlet attempt recorded as consistent or inconsistent; an outlet net above the shared grade basis is held with a text banner "This outlet paid a premium for the same defect - a parity finding, not a discount".
- **Primary flow**: pick a lot -> see the shared grade and any hold -> compare four nets with reasons -> fix moisture or unit first if needed -> sell to the best honest net -> read the receipt.
- **Empty state**: "No saleable lots. Harvest a crop or clear a hold first."

## Data and server needs

- A per-outlet quote projection on `SaleableLotView` (`protocol.ts:647-677`): outlet id and label, accepted units, grade, moisture/dockage, channel fee, freight and net, each with the reason it differs.
- A shared hold projection: active, kind, end day, days remaining and clearing tool, from `lotHoldActive` and the refusal state (`food-safety.ts:473-485, 545-592`).
- Unit acceptance per outlet and supported conversions, from the same authority as `bushelOnlyLotBlock` (`market-sale-paths.ts:262-330`).
- A parity flag per outlet attempt: consistent or inconsistent, with the shared grade basis and the outlet net, so the UI never recomputes the comparison.
- `settlementDetails` passed into the Market desk's `MarketingSignals` (`market-desk.tsx:705-710`) so `SettlementTicketBoard` (`market-depth.tsx:397-457`) is live.
- Haul work-order status per outlet attempt so a rejected load shows the work order as cancelled, not silently gone.
- Keep `redactSeeds` (`observation.ts:77`): prices and grades are settled values, not seeds.

## Accessibility

- Grade is a letter plus words, moisture a percent, and units are spelled out; the net column is right-aligned with tabular figures.
- The comparison table is keyboard navigable and reads a summary row aloud: "Four outlets compared, best net is the direct buyer at $X because of the lower channel fee."
- A hold is icon plus text plus colour, never colour alone; the banner is `role="status"` and the disabled chips carry the reason in their accessible name.
- Reduced motion: the comparison numbers do not count up; they are static.
- "Dockage" is explained as "a deduction for moisture or foreign material" (`glossary.ts:106-109`).
- A refusal keeps the lot and quantity selected and moves focus to the offending unit or hold control.

## Player mental model and learnability

- **Prerequisites:** a lot has a grade and a unit, and outlets buy different units for different uses.
- **Likely misconception:** one outlet will ignore the defect if the lot is split; the shared grade line and the hold banner correct it.
- **First success:** comparing four outlets and understanding why the nets differ.
- **Teaching order:** lot card -> elevator -> direct buyer -> units -> florist and processing -> holds.
- **Safe practice:** Practice mode; sales can be previewed without committing and splits can be undone.

## Usability risks

- **A higher net is mistaken for better quality handling** - prevention: the table shows the same grade for all and itemizes channel fees; recovery: the receipt explains each line.
- **Splitting a lot is assumed to reset the hold** - prevention: the hold follows the lot id across splits; recovery: the split card carries the hold.
- **A unit mismatch is discovered after loading** - prevention: the outlet chip disables for a wrong unit; recovery: conversion is offered in place.
- **Trust risk: an outlet silently pays a premium for a defect** - prevention: the parity ribbon and a per-row grade cell; recovery: the row is held as a finding until acknowledged.

## Emotional experience and pacing

- **Before:** the gambler's itch to find a soft outlet.
- **During:** comparison, then the mild disappointment that the market is fair.
- **After:** trust in the ticket.
- **Peak and ending:** the peak is seeing the identical grade line across four tickets; the ending is the best net chosen for a real reason. Remove the feeling that the market is arbitrary.

## Juice and feedback moments

- **Comparison settles** (level 2): the net column orders itself and the best honest net highlights with a small "best net" tag; reduced motion: static order; sound: none.
- **Hold blocks all outlets** (level 2): the banner spans the chips and each disables in turn; reduced motion: static banner; sound: one low note, opt-in.
- **Outlet pays a defect premium** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- How many outlets can a beginner compare before the table is overwhelming?
- Should units be auto-converted or taught as a manual step?
- Do channel fees need to be named individually or as one line?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The same persisted lot shows the same grade at every outlet.
- [ ] Moisture shrink and dockage apply at every outlet.
- [ ] An active hold blocks every outlet equally.
- [ ] A unit mismatch is refused before the sale.
- [ ] The best net comes from quality and channel economics, not a missing gate.
- [ ] An outlet paying a premium for the same defect is flagged as a finding.

## Core dependencies (out of scope)

- Grading and price settlement are engine authority; the UI displays the shared grade and the net.
- The canonical discount table is engine data; the UI never applies its own discounts.
- Holds are food-safety authority; the UI shows the block and its end day.
- Unit conversion is engine-owned; the UI offers only the conversions the engine supports.
- If the engine does not publish a net for an outlet, the row shows "Unavailable" rather than an estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-16-testing-probes.md`.
- **Delivered since the report:** proof receipt; envelope witness; call-id replay/conflict ledger; integrity "Try it" drawer with findings; provenance seal; honesty formatters. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The lot view carries one blended quote, not one per outlet: `SaleableLotView` has `netQuoteCentsPerUnit`, `spotQuoteCentsPerUnit`, grade discount, moisture discount and buyer multiplier (`protocol.ts:647-677`), but no outlet rows.
  - The sell wizard chooses a channel and then shows a single settlement estimate for the lot (`grain-sale-wizard.tsx:31-53, 71-87`); there is no side-by-side comparison and no reason per difference.
  - No hold banner exists: an active residue hold is only visible as a PHI label on the grade cell (`market-depth.tsx:123-125`) or as a refusal code after the attempt; `lotHoldActive` (`food-safety.ts:473-485`) is not projected as a dated hold.
  - Unit mismatch is discovered after choosing an outlet: the engine has stable codes (`market-sale-paths.ts:262-330`) but the outlet chips do not disable for a wrong unit and no conversion is offered in place.
  - There is no parity ribbon or parity finding: nothing tells the player that all four outlets share a grade line, and an outlet paying a premium for the same defect would not be flagged.
  - Buyer comparison compares counterparties by standing multiplier (`lot-quality.ts:321-344`), not outlets by channel economics, so "why one pays more" is not answered.
  - The Market desk never passes `settlementDetails` into `MarketingSignals` (`market-desk.tsx:705-710`), so the itemized ticket board is dead code on that surface even though the component exists (`market-depth.tsx:397-457`).
  - No probe ledger records each outlet attempt as consistent or inconsistent.
  - The empty state exists for lots but the outlet comparison has no empty state of its own.
  - The glossary explains Dockage and Shrink (`glossary.ts:106-119`) but not "outlet" or "parity".
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
