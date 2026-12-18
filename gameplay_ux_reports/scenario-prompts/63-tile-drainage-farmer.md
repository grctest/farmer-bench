# Tile drainage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/63-tile-drainage-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk already publishes a dense per-field drainage table: tile installed and condition, effective drainage mm/day, retention fraction with its basis, outlet blocked/control, tile blowout badge, soil pore space, ponding and trafficability with a reason (`src/_astro/src/components/game/water-desk.tsx:1772-1908`), and it explicitly refuses to invent a "dry/moist/waterlogged" word (`water-desk.tsx:1903-1907`). The Field Environment Board repeats soil water, ponding and drainage retention (`field-desk.tsx:1192-1326`), and "Tile drainage" is a contractor booking category (`contractor-desk.tsx:54`, `63`). What is missing is the *engineering and recovery loop*: no install dialog with bounded spacing/depth/coefficient steppers, cost and cash-after, no water-ops three-mode panel, no repair queue with cost and queued-vs-done state, no infrastructure asset inspect/repair flow, and no payoff view separating capital from maintenance. The strongest new finding is that the honesty pattern the prompt asks for already exists in the same table - the client declines to name a waterlogging band - so the design must not quietly invent one.

## What the prompt asks for

- A Drainage desk with a field drainage card, a Water-ops panel, a Repair queue, an Infrastructure list, suggestion cards and a season payoff view.
- A drainage card with a waterlogging band *and a word*, days unworkable, outlet chip, blowout badge, tile coefficient and next inspection.
- Install tile with spacing, depth and coefficient validated against bounds, with cost, cash-after and expected trafficability gain labelled an estimate; frozen ground and cash shortfalls block with a visible reason.
- Control the outlet: retain water when the crop needs it, release it when the field needs to work; block/unblock in one action.
- Notice a blowout, repair it at the engine cost, and see a queued repair distinguished from a completed one.
- Register, inspect and repair infrastructure assets (ditch, culvert, lane, entrance) and see what field work a failed asset blocks.
- Payoff view: workable days, yield, repair cash and capital value per field, tiled vs untouched.
- Receipt in the dialog (field, ft of tile, coefficient, cost, reopen date or "reopens when soil water drops") that persists; ledger line linked.
- Keyboard path, word+icon states, tabular units with metric conversions, text list for the drainage map, reduced motion, first-use terms, 360 px stacked install dialog with 44 px Confirm and axe-clean.

## Current UX support

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-field drainage facts (tile, effective, retention, outlet) | yes | partial | no | Water desk drainage table (`water-desk.tsx:1817-1901`). |
| Waterlogging band with a word | no | no | no | Client explicitly says "Not published - the engine reports pore space, ponded depth and trafficability, not a dry/moist/waterlogged word" (`water-desk.tsx:1903-1907`). |
| Blowout badge + outlet state | yes | partial | no | Blowout badge and outlet blocked/control in the table (`water-desk.tsx:1848-1852`, `1883-1887`). |
| Trafficability with reason | yes | partial | no | Trafficable cell with a `title` reason (`water-desk.tsx:1889-1897`); board shows destructive reason text (`field-desk.tsx:1296-1300`). |
| Install dialog with bounded spacing/depth/coefficient + cost | no | partial | no | No such dialog; contractor desk has a "Tile drainage" booking label (`contractor-desk.tsx:54`, `63`). |
| Water-ops outlet modes with consequences | no | partial | no | Outlet state is read-only in the table (`water-desk.tsx:1883-1887`); no mode picker. |
| Repair queue with cost and queued/done state | no | partial | no | No repair queue; the water desk lists drainage records and assets (`water-desk.tsx:1911-1987`). |
| Infrastructure register/inspect/repair | partial | partial | no | Assets matched by ditch/culvert/tile regex and listed (`water-desk.tsx:41`, `469-474`, `1934-1987`); no inspect/repair flow with cost. |
| Expected drainage gain labelled estimate | no | no | no | No install preview; field environment labels season rain an estimate (`field-desk.tsx:1271-1283`) as a precedent. |
| Payoff view (capital vs maintenance, workable days) | no | no | no | No season payoff surface for drainage. |
| Persistent install/repair receipt + ledger link | no | no | no | Generic receipt stage keeps call lines (`action-dialog.tsx:1043-1083`). |
| Glossary / teaching | partial | partial | no | ditch, culvert, lane, retention entries exist (`glossary.ts:497-546`); tile/blowout/controlled drainage do not. |

## Gaps

- **No Drainage desk to compose the loop.** The facts are in the Water desk table (`water-desk.tsx:1772-1908`), soil water in the Field Environment Board (`field-desk.tsx:1192-1326`), and booking in the contractor desk (`contractor-desk.tsx:54`); no surface turns them into "install → control → repair → payoff."
- **No install dialog.** Spacing (ft), depth (in) and coefficient (mm/day) are not exposed as bounded steppers with ranges, cost, cash-after and a frozen-ground check; the prompt's bounded-input criterion cannot be met.
- **No water-ops control.** The outlet is read-only (`water-desk.tsx:1883-1887`); three modes with one-line consequences and a current soil-water readout are absent.
- **No repair queue.** Blowout and asset failures are visible (`water-desk.tsx:1848-1852`, `1934-1987`) but there is no row with engine cost, a repair action, or a queued-vs-completed distinction.
- **No payoff view** separating install capital from repair cash and workable days.
- **No receipt persistence** and no "reopens when soil water drops" settlement language.
- **No "waterlogging band with a word"** — and this is correct today: the client declines to invent one (`water-desk.tsx:1903-1907`). The prompt's band must be sourced from the engine or shown as "not published."
- **First-use terms incomplete.** Ditch/culvert/lane/retention have glossary entries (`glossary.ts:497-546`); tile, blowout and controlled drainage do not.

## Proposed UX

- **One Drainage desk** with a field card on top, then a Water-ops panel, a Repair queue and an Infrastructure list, and a payoff view at season end. Reuse the Water desk table (`water-desk.tsx:1772-1908`) as the card's data source; no new navigation shell.
- **Drainage card:** field name, a waterlogging band **only if published** (otherwise keep the pore-space/ponding/trafficability trio with the existing "not a waterlogged word" note, `water-desk.tsx:1903-1907`), days unworkable, outlet chip, blowout badge (`water-desk.tsx:1848-1852`), tile coefficient and next inspection. Provide a text list of fields and states for the drainage map.
- **Install dialog (reuse `action-dialog.tsx`):** spacing (ft), depth (in) and coefficient (mm/day) as bounded steppers defaulted from field soil, each with its allowed range shown; cost, cash-after, expected drainage gain labelled an estimate, and a frozen-ground check above Confirm in "The deal" (`action-dialog.tsx:753-784`). A blocked Install writes "frozen ground - next window day X", "cash short $3,500" or "inspection due" on the control with the blocking number (`action-dialog.tsx:846-858`). No metric conversion is invented; show existing mm/day with any published imperial equivalent.
- **Water-ops panel:** three modes (outlet level, blocked, unblocked) with a one-line consequence each and the current soil-water readout from the table (`water-desk.tsx:1827-1834`); an outlet change is instantly reversible.
- **Repair queue:** one row per blowout or failed asset with field, engine cost and a Repair button; show "queued for day X" until settled, and never call a queued repair done. Duplicates are impossible because the queue is keyed by field+asset.
- **Infrastructure list:** each asset with kind, condition, last inspection and the field work it blocks when failed (`water-desk.tsx:1934-1987` is the read source); add Register/Inspect/Repair actions with cost above Confirm.
- **Payoff view:** workable days, yield, repair cash and capital value per field, tiled vs untouched, with capital and maintenance separated.
- **Receipt:** after install or repair, the dialog keeps field, ft of tile, coefficient, cost and reopen date (or "reopens when soil water drops") until dismissed, with the ledger line linked; a queued work order links to its row in `work-orders-desk.tsx`.
- **Suggestions:** reuse `suggestions.ts` and the suggestions panel for "Storm damage: outlet blocked on Field 4," driven by the same published outlet/blowout fields.

## Data and server needs

- Tile design bounds (spacing/depth/coefficient), install cost, cash-after and a frozen-ground check; the client currently reads only installed state and effective mm/day (`water-desk.tsx:1817-1872`).
- An outlet control projection with three modes and consequences, plus a soil-water readout; retention fraction and basis are already published (`water-desk.tsx:1827-1834`).
- Blowout and asset-failure repair costs, a queued-vs-settled state, and a next-inspection date; the assets are already listed (`water-desk.tsx:1911-1987`).
- A "reopens when soil water drops" settlement value and a payoff dataset separating capital from maintenance.
- A waterlogging band with a word, if the engine ever publishes one; until then keep the honest unavailable state (`water-desk.tsx:1903-1907`).
- Privacy: farm-state projections only (`redact.ts:25-45`).

## Accessibility

- Full keyboard path: map → Drainage desk → field → panel → dialog → Confirm; focus trapped and restored (`action-dialog.tsx:264`).
- No colour-only state: waterlogging, outlet and blowout each carry a word and an icon; the current table pairs words with badges (`water-desk.tsx:1848-1852`, `1883-1897`).
- Units everywhere: ft, mm/day, %, $, days with metric conversions shown beside; `tabular-nums` is already used (`water-desk.tsx:1778`).
- The drainage map needs a text list of fields and states (the table can serve as it).
- Reduced motion stops the water-level animation; final values appear.
- Explain tile, outlet, blowout, coefficient and controlled drainage on first use; ditch/culvert/lane/retention already have entries (`glossary.ts:497-546`).
- At 360 px the install dialog stacks spacing/depth/coefficient as full-width rows with ranges and no horizontal scroll, Confirm is a 44 px sticky target, and axe is serious/critical clean; the blowout badge's accessible name reads "blowout - drainage throttled".

## Player mental model and learnability

- **Prerequisites:** water makes soil soft; drains carry water away; fields can be too wet to work; repairs cost money.
- **Likely misconception:** tile means the field is always dry. The card shows outlet state and blowouts and notes a storm can undo drainage (`water-desk.tsx:1848-1887`).
- **First success:** a soggy field reopens a day earlier after the install - today the nearest proxy is reading effective drainage and trafficability in the table.
- **Teaching order:** read the water → install → control the outlet → recover from a blowout → maintain the edges.
- **Safe practice:** practice mode with one field; install previewed with cost and bounds; outlet change instantly reversible.

## Usability risks

- **Field assumed drained when the outlet is blocked** - prevention: outlet chip always on the card and soil-water readout reflects it (`water-desk.tsx:1883-1887`); recovery: unblock in one action.
- **Blowout repair trusted but order unbound** - prevention: repair queue shows queued vs repaired and throttled state stays visible; recovery: a direct repair action with cost.
- **Install cost read as final** - prevention: dialog shows spacing, depth, coefficient and total cost together (`action-summary.ts:78-198` vocabulary); recovery: ledger line links to the design.
- **Capital confused with maintenance** - prevention: payoff view separates install capital from repair cash; recovery: NAV shows asset value.
- **A disabled Install with no visible reason** - prevention: frozen ground, cash or pending inspection written on the control with the blocking number (`action-dialog.tsx:846-858`); recovery: next install window or smaller spacing.
- **Trust risk - missing soil-water readout read as dry** - prevention: "soil water not published" with the last value and date, like the board's "Soil water not published" (`field-desk.tsx:1233-1234`); recovery: next weather tick refresh.

## Emotional experience and pacing

- **Before:** mild frustration - the field is wet and the clock is running.
- **During:** purposeful engineering - choosing a design, setting an outlet, watching water fall.
- **After:** satisfaction when the field works sooner; vigilance after a storm.
- **Peak and ending:** a field reopened early because of your design; ending is the season payoff. Remove the bottomless-money-pit feeling: every repair has a reason and a receipt.

## Juice and feedback moments

- **Field reopens** (level 2): water band drops into workable and the unworkable-days counter stops; reduced motion: static states; sound: none.
- **Outlet set** (level 1): mode chip changes with its one-line consequence; reduced motion: static chip; sound: none.
- **Blowout repaired** (level 2): badge clears and drainage chip returns to active; reduced motion: static badge; sound: short water gurgle, opt-in.
- **Season payoff** (level 3): workable days and repair cash settle side by side; reduced motion: final table; sound: none.
- Decision surfaces stay at level 1; no water animation behind the install form.

## Open questions

- Should controlled drainage be taught with a visible crop-benefit line or only as water level, given only retention fraction/basis is published (`water-desk.tsx:1827-1834`)?
- How much of the infrastructure list belongs here vs a general farm-maintenance desk, which already matches the same assets (`water-desk.tsx:41`, `office-dialog.tsx:159`)?
- Is the blowout the right first failure to teach, or should a blocked outlet come first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Outlet mode and blowout state are always visible on the field card.
- [ ] Tile design inputs are validated against bounds with the range shown.
- [ ] Install and repair show cost before posting and reconcile to the ledger after.
- [ ] A storm-queued repair is distinguishable from a completed repair.
- [ ] The payoff view separates capital, maintenance and workable days.
- [ ] Spacing, depth and coefficient are bounded steppers with ranges and units, and the field is a picker.
- [ ] Expected drainage gain is labelled an estimate until the next weather tick settles it.
- [ ] The install/repair receipt stays in the dialog until dismissed.
- [ ] A missing soil-water value shows "not published", never a dry reading.
- [ ] At 360 px the install dialog has no horizontal overflow, and axe is serious/critical clean.

## Core dependencies (out of scope)

- Tile drainage, controlled-drainage retention and blowout probability are engine models (`water-desk.tsx:1817-1901` reads their outputs).
- Soil water, trafficability and work windows are engine rules shared with other systems.
- Infrastructure failure draws, repair costs and inspection cadence are engine/Night authority.
- Capital value and maintenance accounting are engine scoring truth.
- A waterlogging band with a word is not currently published; the client's refusal to invent one (`water-desk.tsx:1903-1907`) must be preserved, not designed around.
