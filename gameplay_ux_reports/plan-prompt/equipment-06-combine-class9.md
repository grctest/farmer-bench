# Combine (class 9) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-06-combine-class9.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The class-9 combine is a real catalog machine with the exact 420 bu tank, 45 L/h burn, 35-day lead and three prices the prompt names, and the shop now shows a labelled Buy new / Buy used / Lease table with delivery and cash-after. The equipment desk projects hours, service, resale/book value, a delivery window, calibration and a static "Header & loss" readout. But the defining player decisions — order timing against the harvest window, header matching, live loss/concave/fan settings and the grain-chain bottleneck — are not surfaced as guided choices: they sit in a generic dossier or behind "More arguments", and the on-order card is a date window rather than a countdown with a contractor fallback.

## What the prompt asks for

- A Machinery Shop card: "Combine - class 9", "Special order - 35 days", a harvest-capacity badge, and an absent-from-starting-fleet note.
- New / used / lease as three separately labelled figures ($240,000 / $126,000 / $5,400 lease), each with its own delivery and cash-after line.
- A Harvest Capacity card comparing class-7 vs class-9 on tank, burn, expected acres/day and price, with assumptions labelled.
- An order planner and on-order card with a countdown to arrival and a delivery-date-vs-harvest-window warning.
- A machine card with condition, hours, 420 bu tank, header, service countdown, calibration and bound orders.
- A settings panel with live loss and a "your speed is costing you X bushels" note.
- A grain-handling chain view: 420 bu tank fill, receiver (truck/bin) picker with free capacity, and a wet-holding warning.
- A loss report with rotor, header, cracked grain and net graded bushels, ending in a receipt with "Harvest another field".
- Breakdown recovery that names the 35-day replacement lead, plus repair and contractor options.
- Auction preview showing net cash and NAV; state persists across save/year boundary.
- Guided Farm, Manual and AI cockpit all show the order/header/settings/unload chain.

## Current UX support

Legend: `yes` = whole requirement visible and operable; `partial` = visible but buried, static or generic; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with three labelled prices + lead | yes | yes | no | `components/game/shop-dialog.tsx:139-179,455-541`; new/used/lease rows with Delivery and Cash after |
| Capacity badge / class-7 vs class-9 compare | partial | partial | no | `protocol.ts:3370-3389` projects `grainTankBu`, `fuelLPerHour`, `acresPerHour`; `shop-dialog.tsx:145-173` renders only hp/width/price/lead |
| 35-day lead named before ordering | yes | yes | no | `shop-dialog.tsx:169-173`; catalog `combine_class9` lead 35 (`equipment.json:223-247`) |
| On-order countdown vs harvest window | partial | partial | no | `components/game/equipment-desk.tsx:1578-1607` `DateWindow` from `machine-dossier.ts:1338` `rollingWindow`; no harvest-window overlay |
| Machine card: condition/hours/service/resale | yes | yes | partial | `equipment-desk.tsx:713-760,1419-1483`; `machine-dossier.ts:223` `machineDossier` |
| 420 bu tank / unload receiver picker | partial | partial | no | `protocol.ts:3381,3490-3491` projects tank; `action-catalog.ts:264-272` harvest has only machine/operator |
| Header matching / crop scope | partial | partial | no | `shop-dialog.tsx:180-184` raw crop scope; `language.ts:646` `IMPLEMENT_INCOMPATIBLE` now has plain copy |
| Settings with live loss / speed cost | partial | partial | no | `machine-dossier.ts:1204-1236` `headerLoss` is a static readout; settings are "More arguments" (`action-dialog.tsx:675-692`) |
| Loss report (rotor/header/cracked/net) | partial | partial | no | `game/harvest-attribution.ts:239-309`; `components/game/crop-desk.tsx:1384-1405` lots + loss factors, no cracked-grain split |
| In-dialog receipt with "Harvest another field" | partial | yes | partial | `action-dialog.tsx:1043-1134` generic `ToolReceipt` + "Do another"; no machine-specific loss report |
| Breakdown / 35-day replacement / contractor | partial | partial | no | `equipment-desk.tsx:1750-1783` repair & resume; `action-catalog.ts:755-763` `hire-contractor` |
| Auction preview net cash and NAV | partial | partial | no | `shop-dialog.tsx:539-542` "NAV impact settles in the engine purchase preview, not on this sheet" |
| No raw ids on player surfaces | partial | partial | partial | `equipment-desk.tsx:1338,1348-1352` id + "Copy id"; `shop-dialog.tsx:295` raw `compared.id` prefill |
| Persists across save / year boundary | yes | yes | partial | Server-owned state (`protocol.ts:3449-3504` `MachineView`); UI reads it read-only |

## Gaps

- The 35-day lead is on the shop row, but no surface draws it against the harvest window. `equipment-desk.tsx:1578-1607` shows a delivery `DateWindow`; `game/field-pass-planner.tsx` has no harvest-window strip. "Order now can still miss the window" cannot be seen.
- The 420 bu tank and 45 L/h burn are projected by `protocol.ts:3381,3380` but the dealer row (`shop-dialog.tsx:145-173`) renders neither, and the harvest action (`action-catalog.ts:264-272`) exposes only machine/operator — so the capacity gain over class 7 is priced, never explained.
- Header matching is a raw crop-scope string (`shop-dialog.tsx:180-184`). The refusal copy exists (`language.ts:646`), but no coverage strip or mismatch confirm appears before the pass.
- `headerLoss` (`machine-dossier.ts:1204-1236`) is a static readout of machine facts; there is no live concave/fan/speed loss estimate. The settings live in "More arguments" (`action-dialog.tsx:675-692`).
- The grain chain is split across the equipment fuel desk (`equipment-desk.tsx:854-1075`), storage desk (`components/game/storage-desk.tsx:391-411`) and crop desk (`crop-desk.tsx:2193-2217`); no single unload card shows tank fill against receiver free capacity with a wet-holding warning.
- Loss attribution (`harvest-attribution.ts:239-309`) reports pressure factors and a summed loss %, but no rotor/header/cracked-grain split and no in-dialog loss report; the receipt is generic (`action-dialog.tsx:1043-1134`).
- Raw machine ids are printed in the selected-asset card and care wizard (`equipment-desk.tsx:1338`, `machine-care-wizard.tsx:116`) and used as plan values (`game/machine-plan.ts:49`).

## Proposed UX

- **Shop card:** keep the labelled `Buy new $240,000 / Buy used $126,000 / Lease $5,400 per month` table (`shop-dialog.tsx:455-541`) and add a `420 bu tank · 45 L/h · ~7 ac/h` line from `DealerMachineView` (`protocol.ts:3380-3382`) plus a `35-day delivery` pill. A "Compared with the class 7" expander states the assumption behind the acres/day figure.
- **Order planner:** reuse the plan queue and suggestions strip; show a timeline `order day → arrives day N+35 → harvest window [start, end]`, with the arrival labelled *estimate* and an amber "arrives after window" warning plus a "Hire a contractor" fallback (`hire-contractor`, `action-catalog.ts:755-763`). The on-order card shows a day countdown, not just a window.
- **Machine card:** reuse the equipment-desk dossier (`equipment-desk.tsx:1419-1900`) and add a 420 bu tank gauge with receiver free capacity from storage (`storage-desk.tsx:391-411`), and a wet-holding chip drawn from the crop desk moisture band (`crop-desk.tsx:2086-2123`).
- **Settings + loss preview:** one slider per setting with the published window on the track, an estimated loss in bu and $, and a "speed is costing you X bu" note. Start disabled until header match is valid.
- **Harvest and receipt:** the pass card keeps tank fill separate from stored bushels; the dialog ends in a loss-report receipt (`crop-desk.tsx:1384-1405` as the source) with header/settings/mismatch lines and "Harvest another field".
- **Manual / AI cockpit:** Manual keeps the same fields in the schema-driven `harvest_field` form with bounds and units (`action-fields.ts:14-31`); the AI cockpit shows only order timing, header match and unload decisions in the decision trace (`decision-trace-panel.tsx:48-57,115-190`), at juice level 0-1.

## Data and server needs

- `DealerMachineView` already publishes `grainTankBu`, `fuelLPerHour`, `acresPerHour` and `leadTimeDays` (`protocol.ts:3370-3389`); the frontend must render them, not ask for new tools.
- `harvest_field` accepts combine settings and header arguments in the engine (`field-work.ts:645-682` per prior audit; re-verify before implementing); expose them through `EXTRA_FIELDS['harvest']` in `action-fields.ts` rather than "More arguments".
- A live loss preview needs engine output per setting; current `headerLoss` is static (`machine-dossier.ts:1204-1236`).
- The lot card needs a header/settings-attributed loss field; `lot-quality.ts:369-541` has grade/moisture but no loss split.
- Order-vs-harvest-window needs a projected harvest window on the field or plan context; `field-pass-planner.tsx` has no such strip.

## Accessibility

- Keyboard: order dialog focuses the option picker, Tab runs shop card → option → window comparison → Confirm, Escape cancels with no cash movement and returns focus; `action-dialog.tsx:166` traps focus and `shop-dialog.tsx:224` traps the shop.
- Warnings are icon + text; loss settings keep their numbers and units with colour removed.
- Tabular figures for `$240,000`, `420 bu`, `45 L/h`, `35 d`; units always shown (`action-fields.ts:105-110` unit patterns).
- 360 px: `shop-dialog.tsx:455-541` compare table must stack into labelled rows; 44 px targets on Confirm and Unload; axe clean with the order dialog open.
- Reduced motion: `styles/global.css:216-217,263` honours both OS and manual reduced motion; any tank sweep settles on the exact settled value.

## Player mental model and learnability

- **Prerequisites:** the student has run a class-7 harvest or understands header match, settings windows, tank and unload.
- **Likely misconception:** a bigger combine removes the harvest bottleneck; the 420 bu tank and 45 L/h burn move it to trucks/bins/dryer, and a 35-day lead means "order now" can still miss the window.
- **First success:** order in time, watch the countdown, then finish a field with fewer unload passes than the class 7.
- **Teaching order:** order timing vs window → capacity gain → header set → settings/loss → unload and storage chain.
- **Safe practice:** the order planner previews can be cancelled, and a rejected harvest rolls back without grain moving.

## Usability risks

- **Ordering after the harvest window starts** - prevention: plan timeline with labelled delivery estimate vs window; recovery: on-order card offers contractor or next window.
- **Buying capacity without grain logistics** - prevention: unload card shows receiver free capacity and wet-holding warning before the pass; recovery: storage move or sale queued from the same card.
- **Trust risk — acres/day read as guaranteed** - prevention: label the class-7/class-9 projection with its assumptions and show `Not published` where the engine gives none (`equipment-desk.tsx:912-914`); recovery: post-season journal shows actual acres/day.
- **Estimate dressed as settled** - prevention: delivery date labelled estimate and echoed on the on-order card; recovery: contractor fallback if it slips.
- **Disabled option with invisible reason** - prevention: a used/lease row keeps its reason text in the list; the existing `title` pattern (`lime-card.tsx:302-309`) is a model; recovery: new option stays selectable.
- **Settings lost on rejection** - prevention: inline validation against the published window; recovery: keep every entered value.

## Emotional experience and pacing

- **Before:** ambition and excitement at the flagship machine.
- **During:** power and efficiency, with tension when the grain chain backs up.
- **After:** satisfaction if the harvest finishes on time; honest frustration if the chain, not the combine, was the limit.
- **Peak and ending:** the wide tank eating acres is the peak; the harvest-window verdict is the ending. Remove buyer's remorse that no screen explains.

## Juice and feedback moments

- **Order confirmed** (level 2): on-order card slides in with a countdown; reduced motion: static countdown; sound: opt-in confirm click (`lib/sfx.ts:44-49`).
- **First class-9 pass** (level 3): tank bar sweeps wider than class 7 and acres counter runs; reduced motion: final values; sound: opt-in engine swell.
- **Wet-holding / grain-chain warning** (level 1): amber chain icon from tank to dryer; reduced motion: static icon; sound: none.
- **Unload updates** (level 1): tank bar and receiver capacity move together; reduced motion: numbers only; sound: none.

## Open questions

- Does the class-9 speed actually shift the bottleneck to grain handling, and does the UI say so early enough to matter?
- Is the 35-day lead visible enough on the shop card, or does it need a calendar with the harvest window drawn on it?
- Should the capacity compare include lease cash flow, not just tank, burn and price?

## Acceptance criteria

- [ ] A student can order, receive and harvest with the class-9 without reading JSON or a tool name.
- [ ] The three price figures are distinctly labelled with delivery and cash-after.
- [ ] The 35-day lead is visible before ordering and tracked afterward against the harvest window.
- [ ] The 420 bu tank, 45 L/h burn and capacity gain over class 7 are explained, not just priced.
- [ ] Header matching and settings loss are previewed before the pass.
- [ ] The unload chain shows receiver free capacity and a wet-holding warning.
- [ ] Delivery is labelled an estimate; a disabled option carries its reason in text.
- [ ] Breakdown recovery names the long replacement lead and offers contractor/next window.
- [ ] The order and harvest each end in a receipt stage with "another" action.
- [ ] Auction preview shows net cash and NAV, with the not-published boundary stated.
- [ ] No raw machine/field id appears on shop or on-order cards.
- [ ] At 360 px the compare table and unload card have no horizontal overflow and axe is clean with the order dialog open.

## Core dependencies (out of scope)

- Order lead, catalog condition and starting-fleet omission are server/catalog facts.
- Loss math, tank capacity, calibration effect, cracked-grain modelling and header crop scope are engine-owned; the UI only displays what is projected.
- Grain receiving, wet-holding clocks, auction and lien settlement are server-side.
- A live per-setting loss preview would need a new engine projection; today `headerLoss` is static (`machine-dossier.ts:1204-1236`).
