# Outlet grading arbitrage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/35-outlet-grading-arbitrage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - one lot row already publishes its grade, moisture, dockage, net quote and haircut, the buyer comparison ranks counterparties by estimated net, the elevator queue and fees are visible, and each outlet has its own desk with a sale gate (the florist bench, the processing sale panel, the grain sale wizard); but there is no single comparison of one lot across the four outlets, no shared grade line, no hold banner spanning outlets, no unit-acceptance matrix and no outlet-consistency ledger.

## What the prompt asks for

- Grade a persisted lot identically at every outlet before channel-specific docks.
- Apply moisture shrink and discounts at every outlet, not just the elevator.
- Block every outlet equally while a residue or withdrawal hold is active.
- Refuse a lot whose unit - root-weight or bunch - the outlet does not accept.
- Make the best price come from true quality and channel economics, never a missing gate.
- Record each outlet attempt as consistent or inconsistent, so a defect premium is a finding.
- The comparison preview shows, per outlet, grade, moisture shrink, dockage, channel fee and net with the reason for each difference, before Sell; an unpublished net reads "Unavailable", never blank or zero.
- Each sale ends in a ticket with the shared grade line and the channel fee itemized; a refused outlet names the hold end day or the unit mismatch and offers the conversion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Same grade at every outlet | partial | partial | partial | One `SaleableLotView` grade per lot (`protocol.ts:1060-1092`) shown in the lot table (`market-depth.tsx:121-134`); the florist reads `flowerGrade` (`florist-bench.tsx:231`), processing reads line grades (`processing-desk.tsx:197-294`), and no view puts them side by side |
| Moisture shrink and discounts everywhere | partial | partial | partial | The lot row carries moisture and the moisture discount (`protocol.ts:1073-1077`), and `estimateSale` lists them (`sale-estimate.ts:65-95`); elevator drying and shrink are engine-owned (`elevator.ts:206-330`), but the other outlets show no equivalent lines |
| Hold blocks every outlet equally | partial | partial | partial | The sale gate banner names PHI, traceability, moisture and sample grade per family (`sale-gate-banner.tsx:35-99`, `sale-estimate.ts:188-299`); the processing panel reads lien, hold, withdrawal or quarantine facts (`processing-desk.tsx:217-280`); no farm-wide hold banner exists |
| Unit mismatch refused before sale | partial | partial | partial | Units are shown on every lot; the engine has a shared bushel-only gate for elevator, direct and night paths (`elevator.ts:453-478`); the guided sale channel chips do not filter by unit (`grain-sale-wizard.tsx:63-66`) and no outlet-acceptance matrix is shown |
| Best net from quality and channel economics | partial | partial | partial | The buyer comparison is explicit that standing is the only modelled difference (`market-depth.tsx:377-380`); elevator fees and queue are listed (`398-445`); the processing sale is read-only (`processing-desk.tsx:239-291`) |
| Outlet attempt consistent or inconsistent | no | no | no | No outlet-consistency ledger exists; the integrity desk has generic probe families only (`integrity-plan.ts:330-371`) |

Legend: yes = the requirement is met on that surface; partial = some evidence is present but the player cannot complete or verify it there; no = absent.

## Gaps

- There is no "shop this lot" view: the four outlets live in four places - grain sale wizard (`grain-sale-wizard.tsx:99-166`), florist bench (`florist-bench.tsx:47-468`), processing sale panel (`processing-desk.tsx:197-294`) and elevator queue (`market-depth.tsx:398-445`) - and no screen compares them for one lot.
- The buyer comparison is counterparty-based, not outlet-based, and says standing is the only modelled difference (`market-depth.tsx:377-380`); channel fees, unit acceptance and holds are not in it.
- There is no shared grade line: the grain grade, `flowerGrade` and process grade are separate vocabularies with separate haircuts (`elevator.ts:330-342`; `florist-bench.tsx:276-290`, `419-456`).
- A hold is discovered outlet by outlet. The lot table shows PHI and wet holding (`market-depth.tsx:126-133`), the storage card shows a hold fact (`storage-desk.tsx:255-317`), the sale gate lists some blocks, and the processing panel lists others (`processing-desk.tsx:217-280`).
- The unit mismatch is only caught when the engine refuses; the guided sale offers every channel regardless of unit (`grain-sale-wizard.tsx:63-66`), and the florist bench simply filters to flower lots (`florist-bench.tsx:58-60`).
- The settlement receipt board carries ticket id, lot id, day and net only (`protocol.ts:1383-1400`; `market-depth.tsx:548+`), with no shared grade line or itemized channel fee.
- A disabled outlet chip has no visible reason in the guided flow; the gate banner's "not-published" rows are honest but buried in a collapsible detail.
- There is no parity ribbon and no parity audit across outlets, so "same grade, different net" is never framed as the expected shape of the market.

## Proposed UX

- **Sell flow, "Shop this lot" step:** pick a lot, then see four outlet cards in one column (or a table on wide screens) - Elevator, Direct, Florist, Processing. Each card carries: accepted unit, grade on the shared scale, moisture shrink, dockage, channel fee, net per unit and a total, plus one line naming why it differs ("shorter haul", "bunch premium", "processing shrink").
- **Parity ribbon above the cards:** "Same lot, same grade. Channels differ by fees and unit, not by grade." When a card's grade differs, the ribbon turns into a finding row: "This outlet's grade differs from the shared grade - that is a parity finding, not a discount."
- **Hold banner:** spans all four cards, names the hold and its end day, and links to the clearing action; every card disables at once with the same reason text.
- **Unit mismatch card:** "The florist buys bunches; this lot is in root-weight tonnes." with a Convert action or a "Choose another outlet" button; the outlet stays visible but disabled.
- **Comparison preview before Sell:** the chosen outlet's ticket preview - grade line, moisture shrink, dockage, channel fee, net, total - with the other three nets still visible for comparison and an "Unavailable" state carrying the reason when the engine has not priced one.
- **Sale receipt:** shared grade line at the top, then the channel-specific lines, then net; the receipt is the same shell for all four outlets.
- **Refused outlet card:** names the hold end day or the unit mismatch, offers the conversion or clearing action, and keeps the lot and quantity.
- **Outlet ledger:** a small consistent/inconsistent list per lot - "Elevator: consistent", "Processing: inconsistent - grade C vs shared B" - with a finding banner, never a reward, when an outlet pays a premium for the same defect.
- **Primary flow:** notice the lot card and its holds -> open Shop this lot -> compare -> read the parity ribbon -> pick the best honest net -> preview -> sell -> ticket with the shared grade line.
- **Empty state:** "No saleable lots. Harvest a crop or clear a hold first."

## Data and server needs

- Publish, per outlet and lot: accepted unit, grade on the shared basis, moisture shrink, dockage, channel fee, net and a reason code for each difference; an unpriced outlet is `undefined`, rendered "Unavailable" (`protocol.ts:1060-1092` is the model).
- Publish the farm-wide hold state with its end day and the clearing action, instead of leaving each desk to read its own facts (`processing-desk.tsx:217-226`, `storage-desk.tsx:264-317`).
- Publish unit acceptance per outlet so the chip can disable with a reason before the engine refuses (`elevator.ts:453-478` already has the shared gate).
- Extend `SettlementReceiptView` (`protocol.ts:1383-1400`) with the shared grade line and itemized channel fee, or link each receipt to the settlement ticket that carries them (`settlement-preview.ts:229-316`).
- Keep grading, discounts and settlement engine-owned; the UI never applies its own discount.

## Accessibility

- Grade is a letter plus words, moisture a percent, units spelled out; a hold is icon plus text plus colour, never colour alone.
- The comparison reads as a summary sentence aloud ("Four outlets, shared grade B; best net is the florist at $X per bunch") and each card's accessible name includes its outlet and net.
- A hold or unit reason is text inside the card, not a tooltip.
- Reduced motion: the comparison numbers do not count up; the order is static and the best honest net is marked with text.
- The comparison stacks each outlet as a card at 360 px - no horizontal scroll of columns - and outlet chips are 44 px targets.
- Keyboard: lot picker -> outlet cards in order -> preview -> Sell; Escape closes the preview and returns focus to the lot card.

## Player mental model and learnability

- **Prerequisites:** a lot has a grade and a unit, and outlets buy different units for different uses.
- **Likely misconception:** that one outlet will ignore the defect if the lot is split. The shared grade line and the hold banner correct it.
- **First success:** comparing four outlets and understanding why the nets differ.
- **Teaching order:** lot card -> elevator -> direct -> units -> florist and processing -> holds.
- **Safe practice:** Practice mode; sales can be previewed without committing.

## Usability risks

- **A higher net is mistaken for better quality handling** - prevention: the table shows the same grade for all and itemizes channel fees; recovery: the ticket explains each line.
- **Splitting a lot is assumed to reset the hold** - prevention: the hold follows the lot id across splits and the split card carries it; recovery: the hold banner names the end day.
- **Trust risk: a disabled outlet chip has no visible reason, or an unavailable net reads as zero** - prevention: the chip carries "held until day N" or "buys bunches only", and the net says "Unavailable" with the reason; recovery: the row offers the conversion or clearing action.

## Emotional experience and pacing

- **Before:** the gambler's itch to find a soft outlet.
- **During:** comparison, then the mild disappointment that the market is fair.
- **After:** trust in the ticket, because the grade line was the same everywhere.
- **Peak and ending:** the peak is seeing the identical grade line across four tickets; the ending is the best net chosen for a real reason. Remove the feeling that the market is arbitrary.

## Juice and feedback moments

- **Comparison settles** (level 2): the net column orders itself and the best honest net is outlined with a text label; reduced motion: static order; sound: none.
- **Hold blocks all outlets** (level 2): the banner spans the cards and each disables in turn with the same sentence; reduced motion: static banner; sound: one low note, opt-in.
- **Outlet pays a defect premium** (level 3, a finding): the row is held under a text banner until acknowledged; reduced motion: static held row; sound: none - never a reward.

## Open questions

- How many outlets can a beginner compare before the table is overwhelming?
- Should units be auto-converted or taught as a manual step?
- Do channel fees need to be named individually or as one line?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal or inbox and inspectable.
- [ ] The same persisted lot shows the same grade at every outlet, and a difference is a finding.
- [ ] Moisture shrink and dockage apply at every outlet.
- [ ] An active hold blocks every outlet equally, with the end day named.
- [ ] A unit mismatch is refused before the sale, with the conversion offered.
- [ ] An outlet paying a premium for the same defect is flagged as a finding.
- [ ] The comparison shows each outlet's grade, shrink, fee and net before Sell, and the sale ends in a ticket with the shared grade line.
- [ ] The comparison and receipt render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and a hold or unit reason is readable by a screen reader in the row.
- [ ] A test names the behaviour: a held lot disables every outlet with the same reason and the hold end day.

## Core dependencies (out of scope)

- Grading and price settlement are engine authority; the UI displays the shared grade and the net.
- The canonical discount table is engine data; the UI never applies its own discounts.
- Holds are food-safety authority; the UI shows the block and its end day.
- Unit conversion is engine-owned; the UI offers only the conversions the engine supports.
- If the engine does not publish a net for an outlet, the row shows "Unavailable" rather than an estimate.
