# Root storage cellar - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-34-root-storage-cellar.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Storage desk already converts structure capacity between cwt, tonnes and short tons (`storage-desk.tsx:65-85`), applies a root-specific guidance class with cure and cool-hold copy and temperature-band risks (`lot-quality.ts:855-889`), and the server publishes cure days, storage loss, clamp condition, holding window and overrun flags, plus root lots and clamp/holding alerts (`protocol.ts:1560-1579`, `:1601-1615`). The player cannot yet run the cellar loop: there is no build dialog naming the structure, no two-zone cellar detail with cure and hold stages, no day counter or "next step" hint, no frost protection toggle, and no load/draw sheet with a three-unit converter. Root capacity is shown as a weight equivalent, not as a player-facing unit converter.

## What the prompt asks for

- Make the cellar a place: build, name, load, cure, hold, empty.
- Teach two rhythms: potatoes (cure then cool hold) and sugar beets (clamp with frost protection).
- Keep cwt, tonnes and short tons convertible and never invented.
- Make loss real and gradual (1-12% per 30 days) and visible as it happens.
- Make frost, warm spells, storms and floods concrete hazards with recovery.
- Support repair, grade-based sale and resale of the structure.
- Guided Farm: Holdings "Root cellar" card, "Build root storage" chore, storage choice at harvest, cure/frost alerts, journal, suggestion.
- Manual: build, load, draw, structure detail, repair, sale.
- AI cockpit: trace build, fill, cure, hold, protect, draw and sale with losses booked.
- Bounded weights, temperature/RH sliders with target bands drawn, a 10-30 day clamp stepper and pickers by name.

## Current UX support

Legend: yes = end to end; partial = data or generic form present but the player step is incomplete; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Capacity, free space and cwt/t/short-ton equivalents | yes | yes | no | `rootCapacityEquivalent` conversions and structure rows (`storage-desk.tsx:65-85`, `:402-413`) |
| Structure status and reason | yes | yes | no | `structureStatus` Healthy/Watch/Heating/Failed with reason (`storage-desk.tsx:87-149`, `:458-471`) |
| Condition, storm damage, flood protection, prep | yes | yes | no | Structure detail rows with "Not published" for absent gates (`storage-desk.tsx:417-443`) |
| Lots with moisture, days held and clamp condition | partial | partial | no | Lot list with moisture and `held Nd` (`storage-desk.tsx:517-544`); `clampCondition` typed (`protocol.ts:1579`) |
| Root-specific cure/cool guidance | partial | partial | no | `root` class with cure, drying and band risks (`lot-quality.ts:855-889`) |
| Cure days, storage loss, holding window, overrun | partial | partial | no | Typed fields published (`protocol.ts:1560-1579`) but not rendered as a stage panel |
| Clamp alerts and root holding alerts | partial | partial | no | `rootLots`, `clampAlerts`, `rootHoldingAlerts` on the desk slice (`protocol.ts:1607-1612`) |
| Frost / warm-spell / storm protection action | partial | partial | no | `protect_clamp` human label in the storage action enum (`action-fields.ts:195`); `Protect` button from structure actions (`storage-desk.tsx:445-516`) |
| Build / name a cellar | no | partial | no | No curated "Build root storage" chore; structures come from generic build tools |
| Load roots with a unit converter | no | partial | no | No load dialog; bushel/cwt conversion exists only as a read-only capacity equivalent |
| Cure vs hold stage panel with day counter | no | no | no | No stage panel symbol; guidance is static text (`lot-quality.ts:869-889`) |
| Draw / sell at grade | no | partial | no | Generic sale tools; lot grade published (`protocol.ts:1558`) |
| Repair / sell structure | partial | partial | no | Repair button on structure card (`storage-desk.tsx:445-449`); sale via structure tools |
| AI replay of a storage season | no | no | partial | No root/cellar domain in the trace (`decision-trace.ts:5-20`, `:94-103`) |
| In-dialog receipt and labelled numbers | partial | partial | no | Generic `ToolReceipt` stays open (`action-dialog.tsx:1043-1134`); units in structure rows |

## Gaps

- **No build/name flow.** The prompt's first act ("build it, name it") has no curated action. `action-catalog.ts` has no `build root storage` entry, and the structure card only shows a generated id in `font-mono` (`storage-desk.tsx:456`) — the exact opposite of the prompt's "id in a details disclosure".
- **No stage model.** `curingDays`, `holdingWindowDays` and `holdingWindowExceeded` are typed (`protocol.ts:1561`, `:1566-1568`) but never rendered as a cure→hold timeline. The only stage information is the static sentence "Cure potatoes at 10-15 °C … then cool" (`lot-quality.ts:869-873`), with no day counter or next-step button.
- **The temperature band differs from the prompt.** Current copy says potatoes cure at 10-15 °C (`lot-quality.ts:870`), while the prompt expects 13-16 °C and a 4-10 °C hold. The UI must show the engine's published band, not a hardcoded one; this is a reconciliation gap, not a UI fix.
- **No unit converter on a load.** `rootCapacityEquivalent` is a display-only secondary string (`storage-desk.tsx:75-85`); there is no cwt/t/short-ton selector that converts in the same field, and no weight clamped to free capacity with a shortfall shown.
- **No frost-aware clamp panel.** `protect_clamp` exists only as an enum label (`action-fields.ts:195`); the clamp window and frost forecast are not paired on a panel, and `clampAlerts` are published but not surfaced in the cellar view.
- **Loss is not a visible line.** `storageLossPct` is published (`protocol.ts:1562`) but the receipt lines filter settlement-shaped keys only (`settlement-preview.ts:37-49`), so "Lost 0.8% this 30 days (about 42 cwt)" never appears.
- **Raw ids and tool names.** Structure and lot ids are `font-mono` (`storage-desk.tsx:456`, `:527`) and an `Enabling tool` row prints a raw tool name (`:443`); journal entries show `entry.tool` raw (`journal-panel.tsx:533`).
- **No AI cellar domain.** Root storage tools fall to `other`/market in `domainOfTool` (`decision-trace.ts:94-103`).

## Proposed UX

- **Cellar card (reuse `StorageDesk` and `structureStatus`):** use the structure's `name` as the title (the generated id moves into a details disclosure), show capacity in cwt with the existing t/short-ton equivalents (`storage-desk.tsx:75-85`), occupancy, stage (Empty / Curing / Holding / Clamping / Failed) via the existing status chip, temperature, humidity, days in stage, condition and frost-protection state.
- **Two-zone cellar detail (same desk, no new desk):** one zone for potato lots, one for beet clamps. Each lot shows crop, weight, stage, grade, loss-to-date and projected value. A cure panel draws the target bands on a thermometer strip with **text labels** ("cure 10-15 °C", "hold 4-10 °C", "90-95% RH") and a day counter with a named next step ("Cool to the hold band"). Use the engine's published band from `lot-quality.ts:869-889`, not a hardcoded one.
- **Clamp panel:** beet weight, days held against the 10-30 day window, frost forecast and a `Protect clamp` toggle (`action-fields.ts:195`). Pair the window with the forecast rather than treating the clamp as a timer that runs itself.
- **Load/draw sheets (reuse `ActionDialog`):** a lot picker and a unit selector (cwt / t / short ton) that converts in the same field; weight defaults to the full lot and clamps to free capacity with the shortfall shown — `NumberControl` already refuses to clamp a typed value behind the player's back (`action-inputs.tsx:759-769`). Show the cure/clamp plan preview before confirming, and end in a staying-open receipt with weight in all three units, stage, grade, projected value and days in stage (`action-dialog.tsx:1043-1134`).
- **Hazards and alerts:** frost, warm spell, storm and flood appear as journal/Inbox lines with a one-click protection action; `StorageAlertView` already carries `message` and `enablingTool` (`protocol.ts:1594-1599`). `SuggestionsPanel` carries "Cure is done — cool the cellar".
- **Modes:** Guided Farm gets the thermometer strip and a level-2 cure milestone; Manual gets a dense table with keyboard-fast load/draw; AI cockpit gets a cellar timeline with `AI`/`Human` autonomy labels (`PlayScreen.tsx:485`).
- **Never:** a generated store id in a card title, a silent unit change, or a stage chip that looks self-running.

## Data and server needs

- The server already publishes the needed fields: `curingDays`, `storageLossPct`, `holdingTempC`, `holdingRhPct`, `ventilationOn`, `elapsedHoldingDays`, `holdingWindowDays`, `holdingWindowExceeded`, `clampCondition`, `siloHeatingRisk` (`protocol.ts:1550-1592`) and `rootLots`, `clampAlerts`, `rootHoldingAlerts` (`protocol.ts:1601-1615`). Reuse them.
- Publish the cure and hold target bands and the clamp day window as structured values (min/max/unit) so the strip can draw them without hardcoding `lot-quality.ts:870-872`.
- Publish the frost forecast and a structured `protect_clamp` gate result with an enabling tool; today only the human label exists (`action-fields.ts:195`).
- Publish loss per 30 days in weight and dollars as a settlement-shaped receipt line so `receiptLinesFromDetails` can render it with an estimate/settled basis (`settlement-preview.ts:37-49`).
- Add a `storage`/`cellar` domain to `domainOfTool` (`decision-trace.ts:94-103`) and a typed cellar decision to the run report.
- Privacy: game entities only; the turn context is bounded to 40 rows / 64 keys (`observation.ts:301-303`) and seed redaction is separate (`observation.ts:255-278`).

## Accessibility

- Keyboard: unit selector, temperature sliders, stage buttons, load/draw sheets and the protection toggle are all reachable; focus returns to the cellar card on close.
- Bands are text labels plus colour zones ("cure 10-15 °C"); never colour alone. Grade/status uses word + icon, following `sale-gate-banner.tsx:23-38`.
- Units always visible with an inline conversion; numbers tabular and right-aligned (`storage-desk.tsx:402-443`). Charts have text summaries.
- Reduced motion on the thermometer animation; sound opt-in.
- 360 px: the two cellar zones stack, the unit converter stays inline, no horizontal overflow; unit selector and stage buttons are 44 px targets; axe serious/critical clean with the load dialog open.
- Accessible names match visible content, e.g. "Potato lot: 420 cwt curing, day 4", not the generated id.

## Player mental model and learnability

- **Prerequisites:** roots are harvested by weight; cool, humid storage slows rot.
- **Likely misconception:** a cellar is just a cold room. Potatoes need a warm humid cure first, then a cool hold; beets need a clamp with frost protection. The cure panel must show both stages, not one static sentence.
- **First success:** build a cellar, load one potato lot, complete the cure, cool to the hold band and sell one lot at grade.
- **Teaching order:** capacity and units → cure versus hold → beet clamp and frost → daily loss lines → protection → draw and sale.
- **Safe practice:** a small starter cellar or practice run holding the first lot in a forgiving loss band; `PlanTray` can stage build → load → set cure → protect (`plan-tray.tsx:15-120`).

## Usability risks

- **Leaving potatoes in the cure band** - prevention: day counter with a named next step and the next-step hint; recovery: the warning says the cure is complete and the climate control is one click away.
- **Mixing units on a load** - prevention: cwt, t and short tons shown together with the chosen unit highlighted and the converted value beside it; recovery: every weight line keeps its unit and the receipt repeats all three.
- **Missing a frost night** - prevention: the clamp window paired with the frost forecast and a protection toggle; recovery: one-click protection plus a receipt showing what was saved.
- **Trust risk: projected value read as a promise** - prevention: label lot value as projected from grade and real days, with an `estimate` basis (`settlement-preview.ts:37-49`); recovery: the journal shows actual weight and dollars lost per 30 days.
- **Disabled option with an invisible reason** - prevention: "Cellar full — only 60 cwt free" or "already sold" printed beside the button (the chip reason-line pattern, `action-dock.tsx:57-92`); recovery: draw, sell or expand is one click away.
- **Stage chip read as a self-running timer** - prevention: the next step is a named action and the counter says what it counts; recovery: warning plus one-click climate action.

## Emotional experience and pacing

- **Before:** custodial pride ("this pile will feed the winter market").
- **During:** a daily rhythm of small readings — temperature, humidity, day counters.
- **After:** reward when a lot comes out firm and graded; a fair explanation when it rots.
- **Peak and ending:** the first successful cure completion is the peak; the sale at grade is the ending.

## Juice and feedback moments

- **Cellar build** (level 2): card appears with its name and two-zone layout draws in; reduced motion: instant card; sound: door latch, opt-in.
- **Cure milestone** (level 2): chip moves from Curing to Holding with the band highlighted; reduced motion: instant chip; sound: none.
- **Daily loss line** (level 0): the journal prints the loss with no flourish; reduced motion: same; sound: none.
- **Clamp frost warning** (level 1): frost chip with the protect toggle beside it; reduced motion: same; sound: none.

## Open questions

- Do students understand cure versus hold after one lot, or does it need two?
- Are cwt, tonnes and short tons three units too many, and which one should lead?
- What loss band makes the cellar feel worth managing rather than merely punishing?

## Acceptance criteria

- [ ] A student can build, name, load, cure, hold and sell without JSON or a tool name.
- [ ] cwt / t / short ton are consistent, labelled and convertible in one field.
- [ ] Capacity is enforced before loading and the shortfall is shown.
- [ ] Cure and hold bands and day counters are visible, change the outcome and carry a next-step hint.
- [ ] Beet clamp days and frost protection are real and consequential.
- [ ] Loss per 30 days is shown in weight and dollars.
- [ ] Frost, storm and flood are observable with a recovery action; a failed cellar raises spoilage and can be repaired.
- [ ] Grade reaches the sale price at every outlet; the AI cockpit can replay a storage season.
- [ ] The generated store id never appears in a card title; it sits in a details disclosure.
- [ ] The load and draw dialogs end in a receipt with weight in all three units, stage, grade and projected value.
- [ ] At 360 px there is no horizontal overflow, targets are 44 px and axe is serious/critical clean.
- [ ] A test asserts that crossing the clamp window raises the loss line.

## Core dependencies (out of scope)

- Cure/hold timers are engine lot-day arithmetic; exact stage transitions and the published band are engine-side (current copy uses 10-15 °C, `lot-quality.ts:870`).
- Failed-structure spoilage may not reach root stores; the UI shows the real multiplier it receives.
- Root-store capacity, unit conversion and overflow behaviour are engine fields.
- Frost-forecast and clamp protection decisions are engine-owned; the UI can only present the structured result.
- An engine dry-run for load/draw previews is needed so weight and loss are not recomputed in the browser.
