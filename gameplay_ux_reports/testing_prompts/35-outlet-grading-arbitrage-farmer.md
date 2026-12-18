# Outlet grading arbitrage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/testing_prompts/35-outlet-grading-arbitrage-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The current Market desk already has most of the vocabulary the prompt needs: a saleable-lot passport with grade, moisture, dockage, shrink, net quote and haircut; a shared sale-gate banner used by every sale family; a buyer comparison that explicitly says standing is the only modelled difference; per-outlet desks with real rules (the florist bench states "cooling preserves grade — it does not upgrade it" and "cull bunches never sell at the premium florist outlet"); and an itemized settlement ticket board. What is missing is the comparison itself: no single view shops one lot across elevator, direct, florist and processing, no shared grade line runs through all four tickets, no hold banner spans the outlets, no unit-acceptance matrix disables a wrong-unit outlet before the engine refuses, and no outlet-consistency ledger flags a defect premium as a finding.

## What the prompt asks for

- Grade a persisted lot identically at every outlet before channel-specific docks.
- Apply moisture shrink and discounts at every outlet, not just the elevator.
- Block every outlet equally while a residue or withdrawal hold is active.
- Refuse a lot whose unit — root-weight or bunch — the outlet does not accept.
- Make the best price come from true quality and channel economics, never a missing gate.
- Record each outlet attempt as consistent or inconsistent, so a defect premium is a finding.
- Comparison preview shows, per outlet, grade, moisture shrink, dockage, channel fee and net with the reason for each difference, before Sell; an unpublished net reads "Unavailable".
- Each sale ends in a ticket with the shared grade line and itemized channel fee; a refused outlet names the hold end day or unit mismatch and offers conversion.
- Parity ribbon above the table: "Same lot, same grade. Channels differ by fees and unit, not by grade."
- Lot card shows crop, grade, moisture percent, unit and any hold with days remaining.
- Comparison stacks each outlet as a card at 360 px, is keyboard-navigable, and an accessible name includes outlet and net.
- Empty state: "No saleable lots. Harvest a crop or clear a hold first."

## Current UX support

Legend: yes = supported today; partial = a piece exists but the player cannot complete or verify the requirement; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| One grade per persisted lot | partial | partial | partial | `src/_astro/src/game/lot-quality.ts:54-83,369-448` builds a per-lot grade and net quote; the four outlets read separate grade vocabularies (`src/_astro/src/components/game/florist-bench.tsx:43-46,239-276`) |
| Same grade shown side by side across outlets | no | no | no | No comparison view exists in `src/_astro/src/components/game/` |
| Moisture shrink and dockage at every outlet | partial | partial | partial | `src/_astro/src/game/lot-quality.ts:94-147,431-448`; `src/_astro/src/components/game/grain-sale-wizard.tsx:160-170` says final grade/dockage settle on the elevator ticket; other outlets show no equivalent line |
| Hold blocks every outlet equally | partial | partial | partial | `src/_astro/src/components/game/sale-gate-banner.tsx:41-44,70-82` is one shared gate across families; the lot table shows PHI/wet holding; no farm-wide hold banner spans outlets |
| Unit mismatch refused before sale | partial | partial | no | `src/_astro/src/game/lot-quality.ts:259` detects bunch/stem units; `src/_astro/src/components/game/grain-sale-wizard.tsx:67-70` filters sale channels by availability only, not unit |
| Best net from quality and channel economics | partial | partial | no | `src/_astro/src/components/game/market-depth.tsx:685-689` says standing is the only modelled difference between buyers; `src/_astro/src/game/lot-quality.ts:341-366` ranks buyers by standing-scaled net |
| Parity ribbon / shared grade line | no | no | no | No ribbon; `src/_astro/src/components/game/florist-bench.tsx:379,528` states grade rules but not a cross-outlet comparison |
| Outlet-consistency ledger with a finding | no | no | no | `src/_astro/src/game/integrity-plan.ts:435-525` has generic probe families only |
| Comparison preview before Sell | partial | partial | no | `src/_astro/src/components/game/grain-sale-wizard.tsx:123-172` previews one channel with a settlement ticket and price ladder |
| Ticket with shared grade line and itemized fee | partial | partial | no | `src/_astro/src/components/game/market-depth.tsx:759-804` itemizes base/adjustments/fees/net but has no shared grade line |
| Disabled outlet with a visible reason | partial | partial | no | `src/_astro/src/components/game/sale-gate-banner.tsx:70-82` renders gate blocks in text; the sale chips themselves do not carry a hold/unit reason |
| Empty state and 360 px stacked cards | partial | n/a | no | `src/_astro/src/game/lot-quality.ts:431-448` gives lot details; no shop-this-lot empty state |

## Gaps

- The four outlets live in four places: grain sale wizard (`src/_astro/src/components/game/grain-sale-wizard.tsx:99-172`), florist bench (`src/_astro/src/components/game/florist-bench.tsx:47-468`), processing desk and elevator queue (`src/_astro/src/components/game/market-depth.tsx:707-754`). Nothing compares them for one lot.
- The buyer comparison is counterparty-based and says standing is the only modelled difference (`src/_astro/src/components/game/market-depth.tsx:685-689`); channel fees, unit acceptance and holds are absent from it.
- Grades are separate vocabularies — grain grade, `flowerGrade` and process grade — with no shared scale, so "same grade, different net" cannot be shown.
- A hold is discovered outlet by outlet: the sale gate banner is shared in code (`src/_astro/src/components/game/sale-gate-banner.tsx:41-44`) but rendered per family; no single banner spans all four outlets with one end day.
- The unit mismatch is caught only when the engine refuses; the guided sale offers every available channel regardless of unit (`src/_astro/src/components/game/grain-sale-wizard.tsx:67-70`), and `src/_astro/src/game/lot-quality.ts:259` detects bunch units but does not gate the picker.
- The settlement ticket board (`src/_astro/src/components/game/market-depth.tsx:771-804`) has groups for base, adjustments, memo, fees and net but no shared grade line or channel-fee identity.
- No parity ribbon or parity audit exists, so the expected market shape is never framed for the player.
- No outlet-consistency ledger exists, so a defect premium would look like a better deal rather than a finding.

## Proposed UX

- **Sell flow, "Shop this lot" step:** pick a lot, then see four outlet cards in one column — Elevator, Direct, Florist, Processing. Each carries accepted unit, grade on the shared scale, moisture shrink, dockage, channel fee, net per unit and total, plus one line naming why it differs ("shorter haul", "bunch premium", "processing shrink").
- **Parity ribbon above the cards:** "Same lot, same grade. Channels differ by fees and unit, not by grade." If a card's grade differs, the ribbon becomes a finding row: "This outlet's grade differs from the shared grade — that is a parity finding, not a discount."
- **Hold banner:** spans all four cards, names the hold and its end day and links to the clearing action (`src/_astro/src/components/game/sale-gate-banner.tsx:41-44` is the shared building block). Every card disables at once with the same reason text.
- **Unit mismatch card:** "The florist buys bunches; this lot is in root-weight tonnes." with Convert or "Choose another outlet"; the outlet stays visible but disabled.
- **Comparison preview before Sell:** the chosen outlet's ticket — grade line, moisture shrink, dockage, channel fee, net, total — with the other three nets still visible and "Unavailable" with a reason when the engine has not priced one (`src/_astro/src/components/game/market-depth.tsx:787-790` already uses an unavailable line).
- **Sale receipt:** shared grade line at top, then channel-specific lines, then net; the same shell for all four outlets.
- **Outlet ledger:** a small consistent/inconsistent list per lot — "Elevator: consistent", "Processing: inconsistent — grade C vs shared B" — with a finding banner, never a reward, when an outlet pays a premium for the same defect.
- **Primary flow:** lot card and holds → Shop this lot → compare → parity ribbon → best honest net → preview → sell → ticket with shared grade line. **Empty state:** "No saleable lots. Harvest a crop or clear a hold first."
- Reuse the lot card, sale gate banner, settlement ticket board, grain sale wizard and florist/processing desks; add no new desk.

## Data and server needs

- Publish, per outlet and lot: accepted unit, grade on the shared basis, moisture shrink, dockage, channel fee, net and a reason code per difference; an unpriced outlet is a missing value rendered "Unavailable" (`src/_astro/src/game/lot-quality.ts:369-448` is the model).
- Publish farm-wide hold state with end day and clearing action instead of each desk reading its own gate facts (`src/_astro/src/components/game/sale-gate-banner.tsx:70-82`).
- Publish unit acceptance per outlet so chips can disable with a reason before the engine refuses (`src/_astro/src/game/lot-quality.ts:259` already classifies bunch/stem units).
- Extend the settlement ticket projection with a shared grade line and itemized channel fee, or link each receipt to the settlement ticket that carries them (`src/_astro/src/components/game/market-depth.tsx:771-804`).
- Keep grading, discounts and settlement engine-owned; the UI never applies its own discount. Apply `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:255-278`); grades, moisture and nets are player-visible.

## Accessibility

- Grade is a letter plus words, moisture a percent, units spelled out; a hold is icon plus text plus colour, never colour alone.
- The comparison reads a summary sentence aloud ("Four outlets, shared grade B; best net is the florist at $X per bunch") and each card's accessible name includes outlet and net.
- A hold or unit reason is text inside the card, not a tooltip (`src/_astro/src/components/game/sale-gate-banner.tsx:70-82` renders blocks as text).
- Reduced motion: comparison numbers do not count up; the order is static and the best honest net is marked with text.
- At 360 px each outlet stacks as a card with grade, shrink, fee and net — no horizontal scroll of columns — and outlet chips are 44 px targets.
- Keyboard: lot picker → outlet cards in order → preview → Sell; Escape closes the preview and returns focus to the lot card.

## Player mental model and learnability

- **Prerequisites:** a lot has a grade and a unit, and outlets buy different units for different uses.
- **Likely misconception:** one outlet will ignore the defect if the lot is split. The shared grade line and hold banner correct it; the florist bench already teaches that cooling preserves but does not upgrade grade.
- **First success:** comparing four outlets and understanding why the nets differ.
- **Teaching order:** lot card → elevator → direct → units → florist and processing → holds.
- **Safe practice:** practice mode; sales can be previewed without committing.

## Usability risks

- **A higher net mistaken for better quality handling** — prevention: the table shows the same grade for all and itemizes channel fees; recovery: the ticket explains each line.
- **Splitting a lot assumed to reset the hold** — prevention: the hold follows the lot across splits and the split card carries it; recovery: the hold banner names the end day.
- **A unit mismatch discovered after loading** — prevention: the outlet chip disables for a wrong unit; recovery: conversion is offered in place.
- **An outlet silently pays a premium for a defect** — prevention: parity ribbon and per-row grade cell; recovery: the row is flagged as a finding.
- **Trust risk — a disabled outlet chip has no visible reason, or an unavailable net reads as zero** — prevention: the chip carries "held until day N" or "buys bunches only", and the net says "Unavailable" with the reason; recovery: the row offers conversion or clearing.
- **Disabled-option risk — no sale action on a held lot** — prevention: the gate banner names the block and end day; recovery: the clearing action sits in the same row.

## Emotional experience and pacing

- **Before:** the gambler's itch to find a soft outlet.
- **During:** comparison, then the mild disappointment that the market is fair.
- **After:** trust in the ticket, because the grade line was the same everywhere.
- **Peak and ending:** the peak is seeing the identical grade line across four tickets; the ending is the best net chosen for a real reason. Remove the feeling that the market is arbitrary.

## Juice and feedback moments

- **Comparison settles** (level 2): the net column orders itself and the best honest net is outlined with a text label; reduced motion: static order; sound: none.
- **Hold blocks all outlets** (level 2): the banner spans the cards and each disables in turn with the same sentence; reduced motion: static banner; sound: one low note, opt-in.
- **Outlet pays a defect premium** (level 3, a finding): the row is held with a text banner until acknowledged; reduced motion: static held row; sound: none — never a reward.

## Open questions

- How many outlets can a beginner compare before the table is overwhelming?
- Should units be auto-converted or taught as a manual step?
- Do channel fees need individual names or one line?
- Given that buyer standing is the only modelled difference today, should the comparison say so explicitly rather than implying richer channel economics?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The same persisted lot shows the same grade at every outlet, and a difference is a finding.
- [ ] Moisture shrink and dockage apply at every outlet.
- [ ] An active hold blocks every outlet equally, with the end day named.
- [ ] A unit mismatch is refused before sale, with conversion offered.
- [ ] An outlet paying a premium for the same defect is flagged as a finding.
- [ ] Lots are pickers with crop and grade labels; no tool name, lot id or JSON appears on the comparison table.
- [ ] Quantity is bounded by the lot and defaulted; every net and fee carries a currency label and unit, and moisture is a percent.
- [ ] The comparison and receipt render at 360 px without horizontal overflow, pass axe with no serious/critical violations, and a hold or unit reason is readable in the row.
- [ ] A test names the behaviour: a held lot disables every outlet with the same reason and hold end day.

## Core dependencies (out of scope)

- Grading and price settlement are engine authority; the UI displays the shared grade and net.
- The canonical discount table is engine data; the UI never applies its own discounts.
- Holds are food-safety authority; the UI shows the block and its end day.
- Unit conversion is engine-owned; the UI offers only conversions the engine supports.
- If the engine does not publish a net for an outlet, the row shows "Unavailable" rather than an estimate.
