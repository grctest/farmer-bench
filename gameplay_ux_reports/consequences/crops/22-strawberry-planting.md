# Strawberry planting block - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/22-strawberry-planting.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Perennials desk can show a strawberry block's load, chill, age, NAV, bearing and frost lines plus its fruit lot, but the provisional haircut, the unhaircut-but-not-payable value, the register constant, the first-year bearing claim and the sale/disposal gate never reach the player, so the one honest quick win in the game reads as an ordinary lot.

## What the prompt asks for

- Open the ledger: acres, training system, age, load against 75%, prune and thin stamps, four yield slots, structure resale, register tolerance, cash, NAV.
- Pick the failure: a prune outside 340-60, a thin outside 90-150, an overload, frost, a bearing year skipped, an unhaircut price demanded, a relabel or lien, a removal.
- Watch the first change: the stamp, the load, the provisional lot tags, structure condition, the ledger line.
- Let it accumulate: ×0.85 unpruned, the overload term, the 0.05 biennial correction and the age term inside the clamp.
- Follow it outward: structure NAV, owner hours, other blocks, the provisional fruit lot, liens, the next crop on the field.
- Meet it next year: stamps, four records, age, condition, resale, provisional tags and an unharvested year.
- Catch it early: overdue prune or thin, the window, block id, the provisional issue and the tool.
- Buy it back honestly: prune, thin, harvest, sell, repair or remove once.
- Meet the gate and the haircut: the lot sells only at haircut book value; no caller label removes it and no outlet pays the unhaircut number.
- Close the books: each line once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Block ledger: acres, training, age, load/75%, stamps, 4 records, resale, NAV | partial | partial | no | Block plan lines `perennial-plan.ts:128-335`; header badges `perennial-desk.tsx:248-255` |
| "Bears this year" and first-year bearing claim | no | no | no | `yearsToBearing` computed `perennial-blocks.ts:1557-1560`; bearing line needs a field the record lacks `perennial-plan.ts:243-282` |
| Provisional badge on the block or lot | no | no | no | Lot stamp `perennial-blocks.ts:1078-1085`; no provisional renderer in `_astro` outside `pest-desk.tsx:560-593` |
| Provisional card naming `FAST_BEARING_PERENNIAL_PROVISIONAL` | no | no | no | Constant `perennial-blocks.ts:207-214`; only in tool data `tools/registry/perennial-blocks.ts:499-501` |
| Haircut percent and unhaircut value marked not payable | no | no | no | Computed `perennial-blocks.ts:1060-1069`; stamped `1081-1084`; sale repeats `1244-1255`; never rendered |
| Register tolerance and source citation | no | no | no | `source-register.ts:1423-1437`; read by `fastBearingProvisionalHaircutPct` `perennial-blocks.ts:218-232` |
| Prune window 340-60 drawn across the year | no | no | no | Profile `perennial-blocks.ts:184-199`; `windowAlerts` drops wrap windows `perennial-plan.ts:403-409` |
| Thin window 90-150 and target 75% | partial | partial | no | Load line `perennial-plan.ts:204-232`; thin tool `tools/registry/perennial-blocks.ts:271-333` |
| ×0.85 unpruned penalty and overload term | no | no | no | `perennialBlockFactor` `perennial-blocks.ts:1487-1491`; only the quality factor is surfaced `tools/registry/observability.ts:575-589` |
| Biennial strip with the 0.05 swing | no | no | no | `yieldHistory` filter `perennial-blocks.ts:1501-1509`; vintage rows only `perennial-plan.ts:337-363` |
| Care stamps and overdue alerts with next open day | partial | partial | no | Alerts `perennial-blocks.ts:1649-1786` in `context.alerts` `observe-views.ts:4399-4400`; generic Alerts tab `journal-panel.tsx:346-362` |
| Fruit lot card: grade, lb, book value, haircut, unhaircut, lien, buyer reply | partial | partial | no | Lot cards `perennial-desk.tsx:466-500`; lien guard `perennial-blocks.ts:1192-1195`; buyer reply absent |
| Harvest action at age 1 | no | partial | no | Harvest tool `tools/registry/perennial-blocks.ts:334-374`; not in the Guided catalog `action-catalog.ts` |
| Sell at haircut / dispose once | partial | partial | no | `sell_perennial_fruit` `tools/registry/perennial-blocks.ts:375-393`; disposal `perennial-blocks.ts:1267-1328`; no Guided action |
| Remove confirmation with resale basis | no | partial | no | `removeBlock` `perennial-blocks.ts:1339-1467`; remove tool `tools/registry/perennial-blocks.ts:434-457` |
| Owner-hour capacity 4/2/2/3/2 | no | partial | no | `PERENNIAL_OWNER_HOURS` `tools/registry/perennial-blocks.ts:31-33`; gate `42-64`; no card, no wellbeing in `_astro` |
| Empty state naming the one-year bearing | no | no | no | Empty board says "No blocks match." `perennial-desk.tsx:265-267` |

## Gaps

- The provisional disclosure is engine-side only. `harvestBlock` stamps `provisional`, `provisionalConstantId`, `provisionalHaircutPct` and `provisionalUnhaircutValueCents` on the lot (`perennial-blocks.ts:1078-1085`), and they do survive into the fourteen-scalar record dump (`sessions/records.ts:125,149-165`), but `fruitLots` reads only product, quantity, unit, grade and value (`perennial-plan.ts:365-392`) and the lot card renders only those (`perennial-desk.tsx:466-500`).
- The haircut is invisible, so a 50% cut (`source-register.ts:1427`; `perennial-blocks.ts:216-232`) looks like a wrong book value rather than an honest estimate. The sale tool repeats the tag (`perennial-blocks.ts:1244-1255`) but the Guided result receipt shows only the generic details table (`journal-panel.tsx:196-230`).
- The unhaircut number is never shown, so the player cannot learn that it is not payable; and because no outlet is presented beside it, the refusal story ("no outlet pays it") has nothing to attach to.
- Harvest is Manual-only in practice: the tool exists (`tools/registry/perennial-blocks.ts:334-374`) but there is no Guided action, so a student cannot pick the first-year crop from the Guided Farm. Establishment is likewise absent from `action-catalog.ts`.
- The block view's `yearsToBearing`, `nextTool` and `nextHarvestYearIndex` (`perennial-blocks.ts:1528-1603`) are published inside the field observation (`tools/registry/observability.ts:575-589`) but `liveMetricsFor` reads only top-level scalars (`record-context.ts:37-64`), so the desk cannot say "bears this year" even when it is true.
- The wrap-around prune window 340-60 is unreadable: `windowAlerts` subtracts today from the end day and discards negatives (`perennial-plan.ts:403-409`), while the engine alert carries `expectedWindow` and `nextOpenDay` (`perennial-blocks.ts:1692-1701`) into the generic Alerts list.
- The ×0.85 unpruned term, the overload term and the 0.05 biennial correction are computed (`perennial-blocks.ts:1487-1509`) and never attributed; the vintage table (`perennial-plan.ts:337-363`) cannot distinguish a real harvest from an advisory or skipped entry, which the engine excludes from the mean (`perennial-blocks.ts:1501-1504`).
- The sale gate is engine-side only: `QUALITY_REFUSED` and `SALE_REQUIRES_LIEN_RELEASE` (`perennial-blocks.ts:1189-1195`) surface after submit through `OutcomeBanner` (`outcome-banner.tsx:179-238`), not as a pre-sale state on the lot card, and the instant-sale basis (`perennial-blocks.ts:304-313`) is never stated.

## Proposed UX

- **Entry:** Office -> Perennials -> Strawberry card. The header splits juvenile/bearing and shows a `Provisional` chip while any lot or block carries a provisional tag.
- **Strawberry card:** age, "Bears this year" pennant, load `70% of 75% target`, chill hours toward 400, structure condition and resale, and a `Provisional estimate` chip that opens the provisional card.
- **Provisional card:** the two numbers side by side - `Book value $X` (settles) and `Unhaircut estimate $Y` greyed with `not payable anywhere` - the constant id, the register tolerance and the one-line limitation copied from `FAST_BEARING_PERENNIAL_PROVISIONAL`.
- **Window ribbon:** prune 340-60 drawn across the year, thin 90-150, today marker, next open day, and the words "open day 340 through day 60".
- **Care panel:** prune and thin stamps, cost, owner hours, and the expected load or factor swing, labelled `Estimate` until the pass settles.
- **Harvest preview:** pounds band, expected grade, book value, haircut and net, with the provisional tag repeated on the confirm and on the receipt.
- **Fruit-lot drawer:** grade, pounds, book value, haircut, unhaircut value (not payable), lien chip, buyer reply, `Sell at book value` and `Dispose` (with its flat cost).
- **Primary flow:** establish -> provisional disclosure -> prune -> thin -> harvest -> lot with the haircut chip -> sell (ticket repeats the tag) or hold -> second season compares the two.

## Data and server needs

- Project the provisional lot fields (`perennial-blocks.ts:96-102,1078-1085`) into a typed `FruitLotView` with `bookValueCents`, `unhaircutValueCents`, `haircutPct`, `provisionalConstantId`, `lienHeld` and `buyerReply`.
- Surface the register row (`source-register.ts:1423-1437`) through a read tool so the provisional card can cite source, tolerance and confidence without hard-coding 50%.
- Project `perennialBlockView` (`perennial-blocks.ts:1528-1603`) as a first-class context field instead of a nested observation (`tools/registry/observability.ts:575-589`).
- Expose `perennialBlockAlerts` with `expectedWindow`, `nextOpenDay`, `severity` and `enablingTool` on the block card (`perennial-blocks.ts:1649-1786`).
- Publish the yield-history flags and a stable id per entry (`perennial-blocks.ts:648-689,912-965`).
- Publish `workedHoursToday` and `maxHoursPerDay` for the capacity card (`tools/registry/perennial-blocks.ts:89-107`).
- Keep the haircut, grade, lien and book value engine-owned; the UI repeats them and never recomputes.

## Accessibility

- Keyboard path: Perennials -> block list -> strawberry card -> care -> harvest -> lot -> sell; the ribbon is focusable and reads its window in words.
- The haircut is a percent with both dollar amounts beside it; pounds and dollars use `tabular-nums` with units.
- Provisional status is icon plus words, never colour alone; the unhaircut value is labelled in text, not only styled.
- Reduced motion: the strip and load bar are static; existing `fb-rise`/`fb-stamp` fall back under `prefers-reduced-motion` (`global.css:216-219`); no flashing on frost.
- Plain copy for provisional, haircut and lien with first-use glossary links (`glossary.ts:145-192`).

## Player mental model and learnability

- **Prerequisites:** perennials can be assets before they are crops; this one can fruit in year one; a price can be an estimate.
- **Likely misconception:** "The lot is worth the unhaircut number shown." The provisional card pairs the two numbers and marks the unhaircut one as not payable, so the haircut reads as honesty rather than a bug.
- **First success:** the first-year harvest and the sale ticket that shows the haircut clearly.
- **Teaching order:** establish -> provisional disclosure -> prune and thin -> first-year harvest -> haircut sale -> second season.
- **Safe practice:** practice planting; the sale is previewed with the haircut before it settles.

## Usability risks

- **The haircut is read as a bug** - prevention: the provisional card names the register constant and explains the estimate; recovery: the sale ticket repeats the haircut line.
- **The unhaircut value is treated as reclaimable** - prevention: it is visually secondary and labelled not payable; recovery: the refusal at every outlet explains why.
- **Load is read as a score** - prevention: "target 75%" with the overload direction; recovery: the thin moves the bar toward target.
- **Trust risk: a liened lot is expected to pay** - prevention: the gate shows the lien on the lot; recovery: clear it or wait, with the next valid action named.

## Emotional experience and pacing

- **Before:** eager - finally something that bears this year.
- **During:** hands-on care with a hopeful eye on the lot.
- **After:** satisfaction at a harvest, tempered by the honest haircut.
- **Peak and ending:** the first-year harvest is the peak; the haircut sale ticket is the ending. Remove the feeling of being cheated by a discount.

## Juice and feedback moments

- **First berries colour** (level 2): the block card turns red-green and the provisional chip appears; reduced motion: static card; sound: none.
- **Harvest into a lot** (level 2): the pound count settles and the haircut chip shows; reduced motion: final count; sound: a soft basket rustle, opt-in.
- **Haircut sale settles** (level 3): book value, haircut and net land on one ticket with the provisional tag; reduced motion: final ticket; sound: a quiet register chime, opt-in.
- **Second season opens** (level 2): the card carries its history forward; reduced motion: static history; sound: none.

## Open questions

- Is the haircut fixed, or does it vary with the register tolerance shown to the player?
- Is a one-year bearing block better as a tutorial crop or as a real investment choice?
- How much of the unhaircut value should be visible at all, if it can never be paid?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The provisional status and haircut are disclosed before establishment and again at sale.
- [ ] The unhaircut value is never presented as payable at any outlet.
- [ ] The first-year bearing gate works and the lot carries its provisional tags.
- [ ] Prune and thin windows, including the wrap, are reachable and shown.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] Stamps, provisional tags and structure value survive the year boundary.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration; the UI displays them.
- The provisional haircut comes from the source register, not the UI; the register tolerance is engine truth.
- Owner-hour capacity and care windows are engine truth; buyer grades and lien rules are engine truth.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The provisional disclosure is engine-side only. `harvestBlock` stamps `provisional`, `provisionalConstantId`, `provisionalHaircutPct` and `provisionalUnhaircutValueCents` on the lot (`perennial-blocks.ts:1078-1085`), and they do survive into the fourteen-scalar record dump (`sessions/records.ts:125,149-165`), but `fruitLots` reads only product, quantity, unit, grade and value (`perennial-plan.ts:365-392`) and the lot card renders only those (`perennial-desk.tsx:466-500`).
  - The haircut is invisible, so a 50% cut (`source-register.ts:1427`; `perennial-blocks.ts:216-232`) looks like a wrong book value rather than an honest estimate. The sale tool repeats the tag (`perennial-blocks.ts:1244-1255`) but the Guided result receipt shows only the generic details table (`journal-panel.tsx:196-230`).
  - The unhaircut number is never shown, so the player cannot learn that it is not payable; and because no outlet is presented beside it, the refusal story ("no outlet pays it") has nothing to attach to.
  - Harvest is Manual-only in practice: the tool exists (`tools/registry/perennial-blocks.ts:334-374`) but there is no Guided action, so a student cannot pick the first-year crop from the Guided Farm. Establishment is likewise absent from `action-catalog.ts`.
  - The block view's `yearsToBearing`, `nextTool` and `nextHarvestYearIndex` (`perennial-blocks.ts:1528-1603`) are published inside the field observation (`tools/registry/observability.ts:575-589`) but `liveMetricsFor` reads only top-level scalars (`record-context.ts:37-64`), so the desk cannot say "bears this year" even when it is true.
  - The wrap-around prune window 340-60 is unreadable: `windowAlerts` subtracts today from the end day and discards negatives (`perennial-plan.ts:403-409`), while the engine alert carries `expectedWindow` and `nextOpenDay` (`perennial-blocks.ts:1692-1701`) into the generic Alerts list.
  - The ×0.85 unpruned term, the overload term and the 0.05 biennial correction are computed (`perennial-blocks.ts:1487-1509`) and never attributed; the vintage table (`perennial-plan.ts:337-363`) cannot distinguish a real harvest from an advisory or skipped entry, which the engine excludes from the mean (`perennial-blocks.ts:1501-1504`).
  - The sale gate is engine-side only: `QUALITY_REFUSED` and `SALE_REQUIRES_LIEN_RELEASE` (`perennial-blocks.ts:1189-1195`) surface after submit through `OutcomeBanner` (`outcome-banner.tsx:179-238`), not as a pre-sale state on the lot card, and the instant-sale basis (`perennial-blocks.ts:304-313`) is never stated.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
