# Growing the farm without changing the shape of the season - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/01-domain-activation-tick-set-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - domain desks really appear because state exists and the day/phase/round header is stable, but there is no Enterprises strip, no Farm shape panel, no "what stays the same" preview or receipt, and no plan re-baseline chip.

## What the prompt asks for

- **Grow the enterprise set honestly:** activating livestock, bees, machinery or land adds its cards, chores and tools because the state exists, not because a flag was flipped.
- **Keep the day stable:** four phases, their round budgets and the 365-day season read identically before and after any activation.
- **Keep seasons comparable:** two runs under the same seed and ruleset can be compared even when one has more enterprises active.
- **Validate before running:** a newly active domain is checked for supporting state; a missing piece is a plain-language warning, not a silent no-op.
- **Teach the trade-off:** the student sees what a new enterprise asks of them (chores, cash, attention) before they pay.
- **Protect the plan:** a pivot never silently invalidates the whole-farm plan the player recorded.
- **Where it appears:** Guided Farm's Enterprises strip, Enterprise card, Season card, activation journal line and plan chip; Manual's shop forms and Farm shape readout; the AI cockpit's before/after domain set and unchanged tick-system list.
- **Core loop:** notice chips and the Season card -> open an enterprise card -> read what it adds, costs and "the shape of the day stays the same" -> confirm -> see the chip active, new cards, receipt and an unchanged Season card -> assign chores and update the plan.
- **Screens:** Enterprises strip with state words and capability badges; Enterprise card; Season card with a lock label; Farm shape panel per domain; activation receipt "No phase or day was inserted"; empty state "No extra enterprises yet."
- **Never hide:** a machine adds a dispatch slot only once delivered and serviceable, and new land changes the acreage the plan must cover.
- **Estimates vs settled:** projected season value is an estimate; activation cash and receipts come from the ledger.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Active-domain set visible | no | no | no | The engine publishes `domains` and `capabilities` in the observation (`observe.ts:3668-3669`), but `TurnContext.observation` is untyped (`protocol.ts:1194`) and no component renders them |
| Enterprises strip with state chips | no | no | no | The Farm Office is a tab list that grows with records (`office-dialog.tsx:63-200`); no chip strip exists on the farm board |
| Enterprise card: what it adds / stays the same | no | no | no | The shop only says "preview open in the purchase form" per tab (`shop-dialog.tsx:112-150`) |
| Season card: day, phase, rounds | yes | yes | partial | Header badges `GameScreen.tsx:754-766`; `Hud` with `SeasonJourney` and season progress `farm-summary.tsx:45-79`, `season-journey.tsx:12-39`; `horizonDays` in `SessionView` (`protocol.ts:589`) |
| Season card lock label | no | no | no | No "enterprise changes never alter the season" copy anywhere in `src/_astro/src` |
| Farm shape panel (enabled/present/needs attention) | no | no | no | `domainCapabilityMap` yields exactly these rows (`active-domains.ts:49-105`); no UI surface consumes them |
| Needs-attention state on a dead card | no | no | no | `assertDomainCapabilities` throws server-side (`active-domains.ts:109-116`); the player sees a generic error, not a named missing piece |
| Activation receipt | partial | partial | partial | Turn results render as a generic summary with details (`action-dialog.tsx:249-336`, `game-ui.tsx:126-167`); no "no phase or day was inserted" line |
| Journal line for activation | partial | partial | no | Journal entries come from turn results and codes (`language.ts:1-153`, `journal-panel.tsx:107`); no domain-specific sentence |
| Plan chip when a plan needs re-baselining | no | no | no | `record_farm_plan` and `get_farm_plan_status` exist (`farm-plan.ts:22-105`); nothing in the dashboard calls or shows them |
| Comparable seasons under one ruleset | partial | partial | partial | Runs and Compare exist (`RunsScreen.tsx:103-186`, `CompareScreen.tsx:39-48`); comparison is by run score fields, not enterprise mix |
| Machine slot only when delivered/serviceable | no | partial | no | Capacity excludes undelivered and grounded units (`scheduler/capacity.ts:391-417`); no card states this to the player |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent.

## Gaps

- The observation knows the active domains and the capability map (`observe.ts:3668-3669`, `active-domains.ts:49-105`), but the web client never receives them as typed data - `TurnContext.observation` is `unknown` (`protocol.ts:1194`) - so no chip, badge or verdict can be rendered without parsing an untyped blob.
- There is no Enterprises strip and no Enterprise card. `farm-board.tsx` draws fields, herds and buildings only, and the shop tabs are Seeds, Inputs, Animals, Equipment and People (`shop-dialog.tsx:6-12`) - there is no Land tab at all even though `buy_land` exists (`leases.ts:788`).
- The Season card is a passive HUD. It shows day, phase, rounds and the season ribbon (`farm-summary.tsx:45-79`) but never asserts that an activation leaves it unchanged, which is the prompt's central promise.
- The capability report is engine-only. A domain that is enabled but unconfigured either throws (`active-domains.ts:109-116`) or silently produces an empty desk; the player is never shown "bees are active but hive storage isn't set up".
- There is no activation receipt and no plan panel. `record_farm_plan` / `get_farm_plan_status` have no UI, so a pivot can never show "Recorded before your pivot" or an Update plan chip.
- The shop has no capacity preview: buying a machine or hiring a hand shows no slot delta before payment (`shop-dialog.tsx:112-150`), and delivery day is buried in the machine record rather than the purchase.
- `language.ts` has no domain-specific copy; a missing capability or a refused purchase falls through to the generic code-to-words fallback (`language.ts:33-39`).
- There is no "same ruleset, same rhythm" comparison surface; Compare ranks runs by score fields, not by enterprise mix with an identical day count.

## Proposed UX

- **Enterprises strip (Farm board, above the map):** one chip per domain - Crops, Livestock, Bees, Machinery, Storage, Manure, Aquaculture - with an icon, the name and a state word: Active, Available or Needs setup. A capability dot (full, hollow, warning) sits at the end of the chip. Locked chips say why in one sentence ("Hire or buy a machine to unlock Machinery").
- **Enterprise card (opens from a chip):** three short blocks. "What this adds" is a list of desk cards, chores and tools with small icons. "What stays the same" names the four phases, the 365-day season and the round budget, and repeats the lock label. "What it costs" shows the cash range as an estimate and the upkeep. One primary Add button.
- **Season card:** keep the current day/phase/rounds header, add a permanent lock line - "Enterprise changes never alter the shape of the season" - and make it the visual anchor that does not move when a chip activates.
- **Farm shape panel (Office > Overview):** one row per domain with state, capabilities enabled, capabilities present and a plain verdict ("Bees are active but hive storage isn't set up"), plus a Report action for a genuine mismatch.
- **Activation receipt:** an itemized ticket - cash posted, tools unlocked, cards added, chores created - ending with "No phase or day was inserted." It appears in the action dialog result and as a journal entry.
- **Plan panel (new small card):** the recorded plan's enterprise list and date, an "Update plan" chip when the current domain set differs, and the old plan kept as history.
- **Needs-attention card:** "Livestock is active but has no pen. Build a pen first - nothing else is charged." with the enabling action in place.
- **Empty state:** "No extra enterprises yet. Your farm starts with crops; add animals, bees, machines or land whenever you're ready."
- **Primary flow:** notice a chip -> open its card -> read adds/costs/stays-the-same -> confirm -> see the chip turn Active, the new desk cards, the receipt and an unchanged Season card -> assign the new chores -> update the plan.

## Data and server needs

- Add a typed `domains` and `capabilities` projection to `TurnContext` (or `DeskViews`), sourced from `activeDomains` and `domainCapabilityMap` (`observe.ts:3668-3669`).
- Publish, per domain, the activation verbs and their enabling tools (`buy_livestock`, `create_housing`, `buy_machine`, `buy_land`, apiary establish) so a chip can link to the real action.
- Publish the season shape as data: phase list, days per year and rounds per phase, so the card states a fact rather than hard-coded copy (`clock.ts:4`, `SessionView.horizonDays`).
- Add plan status from `get_farm_plan_status` (`farm-plan.ts:103`) and a plan-clientside chip when `domains` differ from the recorded plan.
- Extend the activation result details with `cashPostedCents`, `toolsUnlocked`, `cardsAdded`, `choresAdded`, `phaseInserted: false`, `dayInserted: false`.
- Add `buy_land` to the Shop (Land tab) and `manage_bees`/apiary establish to the catalog.
- Map capability-missing and domain errors to plain copy in `language.ts`.
- Keep seed redaction unchanged; the domain set is not secret.

## Accessibility

- Domain chips are icon + name + state word, never colour only; the state word is in the accessible name.
- The Season card's phase pips carry text and a screen-reader sentence: "Day 40, morning, 5 rounds left."
- The receipt is keyboard reachable, selectable as plain text, and uses tabular figures with units ($, days, phases).
- The Farm shape table is a real table with scope headers and a caption.
- Reduced motion: a chip appears without bounce and the Season card never animates on activation (`global.css:216-227` already disables rise/pulse).
- Plain copy: "tick set" is never shown; the player reads "the shape of the day".

## Player mental model and learnability

- **Prerequisites:** the student knows a farm can run several enterprises and that a day has parts.
- **Likely misconception:** a big new enterprise will slow the day down or add a phase. The Season card must look identical before and after.
- **First success:** buying one machine and seeing a machinery card and slot readout appear while the day counter is unchanged.
- **Teaching order:** chip -> what it adds -> what stays the same -> activate -> receipt -> update plan.
- **Safe practice:** Practice mode with a cheap machine or a single hive; land purchase keeps a second confirmation until its receipt has been seen once.

## Usability risks

- **The Season card appears to reshuffle after activation** - prevention: pin day, phase and rounds and repeat "unchanged" in the receipt; recovery: a help entry explaining that activations never insert phases.
- **A new enterprise card looks usable but is dead** - prevention: the capability report marks Needs attention before the card offers an action; recovery: the card names the missing seam and the enabling tool.
- **A bought machine is assumed to add a slot immediately** - prevention: the preview says "slot available when delivered and serviceable"; recovery: the machinery card shows delivery day and condition.
- **Trust risk: the plan still shows the old enterprise mix** - prevention: an Update plan chip appears after every pivot and never auto-overwrites; recovery: the plan panel labels the old plan with its date and enterprise list.

## Emotional experience and pacing

- **Before:** curiosity with a little worry about overextending.
- **During:** the satisfaction of a purchase that fits a rhythm already understood.
- **After:** ownership and reassurance - a bigger farm, the same day.
- **Peak and ending:** the peak is the first morning after activation when new chores appear inside the familiar phase sequence; the ending is a plan consciously re-baselined. Remove the anxiety that the game secretly changed underneath the player.

## Juice and feedback moments

- **Enterprise chip activates** (level 2): the chip fills, new desk cards settle in under the strip, and the Season card stays perfectly still; reduced motion: instant appearance with a 120 ms highlight; sound: soft latch, opt-in.
- **First chore from the new enterprise** (level 2): the crew line appears with its enterprise tag and settles on assignment; reduced motion: static tag; sound: none.
- **Same-rhythm comparison** (level 3): two season summaries side by side with identical day counts and different enterprise mixes, stamped "Same ruleset, same rhythm"; reduced motion: static stamp; sound: quiet stamp, opt-in.

## Open questions

- Should the Enterprises strip show all domains from the start as locked, or appear progressively as the student is ready?
- Does a student understand "comparable seasons" without a benchmark explanation, or does it need a one-line metaphor?
- Should the receipt prove the tick-system list is identical by name (an expandable detail), or is "the shape of the day" statement enough?
- Which capability rows are honest today, given the engine's map covers only six domains?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Activating any enterprise changes the strip and desk cards but never the day count, phase set or rounds on the Season card.
- [ ] The activation preview states cost, new domain, new chores and what stays the same before confirm.
- [ ] A domain with a missing capability shows a plain-language Needs attention state, never a working-looking dead card.
- [ ] A recorded farm plan is not silently invalidated by a pivot; the UI offers an explicit update and keeps the old plan visible.
- [ ] Two seasons with different enterprise mixes under the same ruleset show the same season length and phase structure.

## Core dependencies (out of scope)

- The engine owns domain resolution from state presence and the fixed tick-system list; the UI only displays them.
- A full per-domain capability report must be published by the engine for the Farm shape panel to be honest.
- Season length, phase windows and round budgets are engine constants; the UI must not imply they are configurable.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-04-information-integrity-interaction-validity.md`.
- **Delivered since the report** (wave run, per the area plan): evidence drawer, release panel + `GET /release`, integrity and run-verify tabs (Boundaries/Records/Money), info workbench, scheduler fairness.
- **Still open:**
  - The observation knows the active domains and the capability map (`observe.ts:3668-3669`, `active-domains.ts:49-105`), but the web client never receives them as typed data - `TurnContext.observation` is `unknown` (`protocol.ts:1194`) - so no chip, badge or verdict can be rendered without parsing an untyped blob.
  - There is no Enterprises strip and no Enterprise card. `farm-board.tsx` draws fields, herds and buildings only, and the shop tabs are Seeds, Inputs, Animals, Equipment and People (`shop-dialog.tsx:6-12`) - there is no Land tab at all even though `buy_land` exists (`leases.ts:788`).
  - The Season card is a passive HUD. It shows day, phase, rounds and the season ribbon (`farm-summary.tsx:45-79`) but never asserts that an activation leaves it unchanged, which is the prompt's central promise.
  - The capability report is engine-only. A domain that is enabled but unconfigured either throws (`active-domains.ts:109-116`) or silently produces an empty desk; the player is never shown "bees are active but hive storage isn't set up".
  - There is no activation receipt and no plan panel. `record_farm_plan` / `get_farm_plan_status` have no UI, so a pivot can never show "Recorded before your pivot" or an Update plan chip.
  - The shop has no capacity preview: buying a machine or hiring a hand shows no slot delta before payment (`shop-dialog.tsx:112-150`), and delivery day is buried in the machine record rather than the purchase.
  - `language.ts` has no domain-specific copy; a missing capability or a refused purchase falls through to the generic code-to-words fallback (`language.ts:33-39`).
  - There is no "same ruleset, same rhythm" comparison surface; Compare ranks runs by score fields, not by enterprise mix with an identical day count.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
