# Controlled drainage retention - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/67-controlled-drainage-retention-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine models outlet mode, a bounded water-table retention share, the effective drainage coefficient and a trafficability gain, and the field row already carries outlet mode, blocked state, effective mm/day and a work-window verdict; but no player surface shows the retained share against its cap, the days blocked, coefficient versus design or the reopening estimate, and changing the outlet is only reachable through the generic tool index or Manual.

## What the prompt asks for

- The outlet as a visible control: outlet mode (free, blocked, controlled), days blocked, drainage coefficient and trafficability on the field card.
- Retention as a bounded, growing share that caps at the engine's bound, never an unbounded mystery.
- Management connected to physics: blocking changes the next day's water balance and the field moisture answer visibly.
- Reopening as a consequence: trafficability follows retained water, so work is genuinely delayed and the work window reflects it.
- The trade taught: the season shows work-window cost against the water and nutrient saved.
- Previews before commitment, next-tick results after, warnings for a wet stretch while blocked and work queued on a closed field.
- Honest labels: the share is a model estimate with its cap; a failed asset derate is not the same as a player-blocked outlet.
- Accessibility: keyboard path, mode as words plus icon, mm/day and % units, reduced motion, one-time explanations.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field card: mode, blocked days, retained share, coefficient, trafficability together | no | partial | partial | The field row carries `outletControl`, `outletBlocked`, `effectiveDrainageMmPerDay` and `trafficable` (`observe-views.ts:3009-3028`); the retained-share readout exists (`observe-views.ts:635-650`) but no component consumes it |
| Outlet control verb (free / controlled / block / unblock) | partial | yes | partial | `manage_water_ops` handles `outlet`, `block` and `unblock` (`water-operations.ts:281-345`); it is an uncovered tool reachable from the tool index (`GameScreen.tsx:269-278`), and no `action-catalog.ts` entry exists |
| Reopening consequence and work window | partial | partial | partial | A blocked field shows in the trafficability hint (`field-desk.tsx:172-180`, `crop-plan.ts:99-109`); `workWindowStatus`/`workWindowCode` are projected (`observe-views.ts:3122-3144`) but unread in Guided Farm; the Manual weather card reads `workWindow` (`components/play/weather-card.tsx:75,138`) |
| Retention labelled a bounded model share with its cap | no | no | no | `controlledDrainageRetention` caps at 0.6 and grows from 0.35 (`water-operations.ts:763-777`); no surface shows the number or the cap |
| Tile detail: design coefficient, condition, asset derate | partial | partial | partial | Effective mm/day appears on the field row (`observe-views.ts:3014-3019`); condition and failed assets appear in the water desk (`water-desk.tsx:1169-1209`); design coefficient is not shown |
| Warnings: wet stretch while blocked, work queued, share near cap | no | no | no | The trafficability block is visible; no near-cap or queued-work warning exists |
| Next-tick water/moisture change after an outlet change | partial | partial | partial | `drainageNightEffects` computes drained mm, pond depth and gain (`tile-drainage.ts:724-788`); the field moisture chip updates generically (`crop-plan.ts:133-147`) with no attribution to the outlet |
| Season summary: retained days vs work-window days lost | no | no | no | No component aggregates outlet history; nothing persists days blocked per season |
| Empty state / no tile system | no | partial | no | Refusal names the reason and `install_tile` (`water-operations.ts:705-715,745-755`); the water desk says `No drainage records reported` (`water-desk.tsx:1143-1149`) |
| Accessibility: mode as words, units, reduced motion | partial | partial | partial | `trafficable` reason is text (`field-desk.tsx:172-180`); no retained-share number or cap, no mode icon, no outlet-specific keyboard path |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list, record or alert; no = absent.

## Gaps

- The `drainageRetention` readout (`observe-views.ts:635-650`) is computed for every field and returned through `projectEnvironmentalDerived` (`observe-views.ts:786-826`), but no frontend or protocol type reads it; it surfaces only inside `get_field_microclimate`/`get_field_status` tool results (`observability.ts:2348-2360`).
- The field row publishes the effective coefficient but not the design coefficient, the retained share, days blocked or the trafficability gain, so the player sees one derived number with no inputs.
- `outletSetDay` is stamped only when the mode changes (`water-operations.ts:726-728`); blocking does not stamp a day, so "blocked 4 days" cannot be shown without engine work.
- A blocked outlet, a blown tile and a failed culvert all collapse into the same effective mm/day number; only the asset list separately hints at condition (`water-desk.tsx:1169-1209`).
- The work-window verdict is projected per field but never rendered in Guided Farm; the only work-window UI is the Manual weather card.
- There is no outlet verb in the Guided Farm action catalog; the player must know to open the tool index and pick `manage_water_ops`.
- No confirmation sentence shows the retention given up by opening, the estimated days to trafficability, or the next likely open day.
- Retention also nudges blowout probability (`tile-drainage.ts:492-496`), and nothing tells the player that holding water is not risk-free.
- No season view reconciles retained water against lost work days, so the central trade is invisible.

## Proposed UX

- **Drainage block on the field card:** a header `Field F-12 · Drainage` and an outlet switch with words `Free`, `Controlled`, `Blocked` plus a small gate icon. Beside it: `Blocked 4 days`, a retained-share bar `38% held · cap 60%`, `6.0 mm/day effective · 12 design`, and a trafficability pill `Closed - too wet` or `Open`.
- **One-line meaning under each value:** `Holding water feeds the crop but keeps machines out`; `The share is a model estimate from days blocked, capped at 60%`; `A failed culvert derates the coefficient separately from your outlet`.
- **Action row:** `Open outlet`, `Hold water`, `Inspect tiles`, `Repair asset` (only when a derate exists). Each opens a small confirm, not a form dump.
- **Outlet confirmation:** `Holding water for 4 more days keeps an estimated 38% of rainfall, but the field stays closed to machinery. Open now to drain in about 2 days.` The drain estimate is labelled `likely`, with the current moisture and drain rate that justify it.
- **Work-window chip:** in the plan queue and the field card, a calendar strip with today, the queued operation, and the blocked days marked by icons; `Next likely open day: 148 (estimate)`.
- **Tile detail drawer:** design coefficient, condition %, outlet state, and an asset derate row with its own repair link, visually separate from the outlet row.
- **Inbox notice after a blocked spell:** `Outlet blocked 6 days on F-12: 47% of rainfall held, 3 work days lost.` with a link to open or keep holding.
- **Season summary:** two bars - water retained (from the moisture history) and work-window days lost - plus the crop response line. Label any nutrient-saving figure a model estimate.
- **Progressive disclosure:** the block shows mode, share, coefficient and pill; the drawer holds inputs, history and maintenance. One drawer per field.
- **Primary flow:** rain -> notice the closed work-window chip -> open the drainage block -> hold or release with the preview -> see the next day's moisture and pill -> plan the next hold for the dry stretch.

## Data and server needs

- Add `drainageRetention` (`fraction`, `basis`, `cap`) from `projectEnvironmentalDerived` (`observe-views.ts:635-650,804-826`) to the field row or a typed `WaterDeskView`, and allowlist it in the observation projection (`observation.ts` key lists).
- Extend the field row with `designDrainageMmPerDay`, `daysBlocked`, `trafficabilityGain`, `tileReopensEstimateDays`, `outletSetDay` and `assetServiceFactor`; today only `effectiveDrainageMmPerDay`, `outletBlocked` and `outletControl` are published (`observe-views.ts:3009-3028`).
- Persist a block-set day in `setDrainageBlocked` (`water-operations.ts:737-761`) so days blocked is a real counter, not a UI guess.
- Add a `manage_water_ops` entry to `action-catalog.ts` with a field picker and `mode|block|unblock`, and return a preview of retained share before/after, effective coefficient and estimated days to trafficability.
- Publish the `workWindow` verdict (`observe-views.ts:3122-3144`, `work-windows.ts`) on the field card and the queued work order.
- Keep the asset derate and the blocked-outlet cause as separate fields in the payload so the UI can distinguish them without arithmetic.
- For the season summary, retain a bounded per-season record of outlet days and held water; if the engine does not retain it, the summary must be labelled unavailable.

## Accessibility

- Keyboard path: field card -> outlet switch -> confirmation -> back to the card, with focus restoration.
- The outlet mode is words plus an icon, never a colour; the retained share always shows the number and the cap.
- Units are consistent: `mm/day` for the coefficient, `%` for retained share, days for the block counter, dollars for repairs.
- Reduced motion: the moisture bar settles instantly and the work-window strip does not animate (`global.css:216-219`).
- The trafficability reason and next open day are text, not a red pill alone.
- One-time plain-language explanations for "retention", "coefficient" and "trafficability".

## Player mental model and learnability

- **Prerequisites:** fields drain through pipes, wet soil blocks machines, and a valve can hold water in the field.
- **Likely misconception:** "blocking the outlet saves water with no cost." The correction shows both sides at once: capped retention and a closed work window.
- **First success:** block for two days, watch the share rise, open, and see the field reopen with the moisture bar dropping.
- **Teaching order:** read the block -> block -> retained share -> closed field -> open -> reopen -> the work-window cost.
- **Safe practice:** practice mode on a low-value field, with outlet changes free and reversible.

## Usability risks

- **A blocked outlet mistaken for a broken tile** - prevention: separate rows, icons and words for "outlet blocked by you" and "asset derate"; recovery: each row links to its own action.
- **The work-window estimate read as a promise** - prevention: label it `likely open` and show the current moisture and drain rate behind it; recovery: the chip updates each day.
- **Trust risk: the retained share looks like a measurement** - prevention: label it a modelled share derived from days blocked and the cap; recovery: the season summary shows the moisture history as the water actually retained.
- **Holding too long punished invisibly** - prevention: a warning when the share nears the cap, when queued work waits, and when blowout risk nudges up; recovery: the "open now" action is always one click away.

## Emotional experience and pacing

- **Before:** a wet field and a closed gate - the farm's rhythm pauses.
- **During:** a deliberate hold-or-release decision, calm and consequential.
- **After:** the quiet satisfaction of a filled soil profile, or the brisk relief of an open field.
- **Peak and ending:** the peak is the field reopening the day before the operation; the ending is the season balance of retention against lost window. Remove nagging and red alarms.

## Juice and feedback moments

- **Retained share grows** (level 1): the bar fills one more segment and the days-blocked counter ticks; reduced motion: final bar; sound: none.
- **Field reopens** (level 2): the trafficability pill flips to `Open` and the moisture bar drops to its settled value; reduced motion: instant flip; sound: a soft water drain, opt-in.
- **Work order resumes** (level 2): the queued chip moves from paused to scheduled with the machine named; reduced motion: static chip; sound: one engine start, opt-in.

## Open questions

- Is the outlet better as a switch, a three-way mode, or a dial for the retained share?
- How much of the water balance does a student need to see before the retained share is believable?
- Should the work-window estimate be a day or a range?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field card shows outlet mode, blocked days, retained share, effective coefficient and trafficability together.
- [ ] Blocking the outlet changes the next day's field water and trafficability, and the player can see the change.
- [ ] The retained share is labelled a bounded model estimate with its cap shown.
- [ ] Queued field work visibly waits on trafficability, with the reason and the next likely open day.
- [ ] A failed asset derate is distinguished from a player-blocked outlet.
- [ ] Where the engine does not publish the derived retention fraction, the card says `not available` and explains the coefficient instead.

## Core dependencies (out of scope)

- The retention factor, the 0.25 blocked derate, the drainage coefficient and the trafficability gain are engine calibration (`water-operations.ts`, `tile-drainage.ts`); the UI displays them.
- The daily field weather tick and tile drainage settlement are engine authority.
- Persisting a blocked-day counter and retaining season-level outlet history may need engine/state work before the season view can exist.
- Asset service derates and repair pricing are engine authority.
- Where the derived retention fraction is not published, the UI must not invent one from the coefficient.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The `drainageRetention` readout (`observe-views.ts:635-650`) is computed for every field and returned through `projectEnvironmentalDerived` (`observe-views.ts:786-826`), but no frontend or protocol type reads it; it surfaces only inside `get_field_microclimate`/`get_field_status` tool results (`observability.ts:2348-2360`).
  - The field row publishes the effective coefficient but not the design coefficient, the retained share, days blocked or the trafficability gain, so the player sees one derived number with no inputs.
  - `outletSetDay` is stamped only when the mode changes (`water-operations.ts:726-728`); blocking does not stamp a day, so "blocked 4 days" cannot be shown without engine work.
  - A blocked outlet, a blown tile and a failed culvert all collapse into the same effective mm/day number; only the asset list separately hints at condition (`water-desk.tsx:1169-1209`).
  - The work-window verdict is projected per field but never rendered in Guided Farm; the only work-window UI is the Manual weather card.
  - There is no outlet verb in the Guided Farm action catalog; the player must know to open the tool index and pick `manage_water_ops`.
  - No confirmation sentence shows the retention given up by opening, the estimated days to trafficability, or the next likely open day.
  - Retention also nudges blowout probability (`tile-drainage.ts:492-496`), and nothing tells the player that holding water is not risk-free.
  - No season view reconciles retained water against lost work days, so the central trade is invisible.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
