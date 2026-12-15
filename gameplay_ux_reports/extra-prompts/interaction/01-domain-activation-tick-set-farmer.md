# Growing the farm without changing the shape of the season - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/01-domain-activation-tick-set-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - active domains really are derived from farm state and the Integrity desk already renders a per-enterprise coverage table, but the Guided Farm has no Enterprises strip or enterprise card, no "shape of the day stays the same" promise, no activation receipt, and no plan re-baseline.

## What the prompt asks for

- **Grow the enterprise set honestly:** activating livestock, bees, machinery or land adds its cards, chores and tools because the state exists, not because a flag was flipped.
- **Keep the day stable:** the four phases, their round budgets and the 365-day season read identically before and after any activation.
- **Keep seasons comparable:** two runs under the same seed and ruleset can be compared even when one has more enterprises active.
- **Validate before running:** a newly active domain is checked for supporting state; a missing piece is a plain-language warning, not a silent no-op.
- **Teach the trade-off:** the student sees what a new enterprise asks of them (chores, cash, attention) before paying.
- **Protect the plan:** a pivot never silently invalidates the whole-farm plan the player recorded.
- **Where it appears:** the Enterprises strip, Enterprise card, Season card, activation journal line and plan chip; Manual's shop forms and Farm shape readout; the AI cockpit's before/after domain set and unchanged tick-system list.
- **Screens:** domain chips with state words and capability badges, a "What this adds / What stays the same / What it costs" card, a Season card lock label, a Farm shape panel with plain verdicts, an itemized activation receipt ending "No phase or day was inserted", and an empty state.
- **Never hide:** a machine adds a dispatch slot only once delivered and serviceable, and new land changes the acreage the plan must cover.
- **Estimates vs settled:** projected season value is an estimate; activation cash and receipts come from the ledger.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Active enterprise set visible | partial | partial | partial | Farm desk shows a collapsed `<details>` of domain badges with "only active domains are published; inactive ones are not reported" (`farm-desk.tsx:608-629`); `domains` is published on `TurnContext` (`protocol.ts:4158-4159`) |
| Per-domain state, capabilities, verdict | partial | partial | partial | Integrity desk's Enterprise coverage table renders Active yes/no, state present/missing/not active, tools and levers (`integrity-desk.tsx:332-453`, mounted `1379-1384`) from `domainCoverage` (`observation.ts:2967-3045`); no chip or farm-board surface |
| Enterprises strip with state words + capability badge | no | no | no | No chip strip exists; the farm board draws fields, herds, buildings and apiary only (`farm-board.tsx:481-586`) |
| Enterprise card: what it adds | no | no | no | Catalog descriptions are one line ("Purchase livestock into the farm", `action-catalog.ts:385`; "Purchase machinery from the dealer", `action-catalog.ts:653`) |
| "What stays the same" lock line | no | no | no | No copy about unchanged phases, rounds or season length anywhere in `src/_astro/src` |
| Season card: day, phase, rounds | yes | yes | partial | HUD stamp and phase strip with rounds (`farm-summary.tsx:29-64`, `213-250`); `SeasonJourney` (`season-journey.tsx:12-39`); horizon is one line in Run details (`farm-summary.tsx:330-333`) |
| Activation preview: cost, domain, chores, unchanged season | partial | partial | no | Generic server dry-run and round cost only (`action-dialog.tsx:294-298`, `361-382`, `467-506`); no domain, chore or season lines |
| Activation receipt "No phase or day was inserted" | no | no | no | Receipt is the generic turn result (`journal-panel.tsx:192-251`, `action-dialog.tsx:883-980`) |
| Journal activation line | partial | partial | no | Lines come from generic code words (`language.ts:1-153`, `journal-panel.tsx:107`); no domain sentence |
| Needs-attention instead of a dead card | no | no | no | `assertDomainCapabilities` throws server-side (`active-domains.ts:109-116`); the player sees a generic error |
| Farm shape panel | no | partial | partial | The capability report exists (`active-domains.ts:126-152`) and is rendered only under Integrity (`integrity-desk.tsx:1379-1384`) |
| Plan protected on a pivot | no | no | no | `farmPlanDesk` is defined (`desk-views.ts:146-150`) but no component consumes it; no plan chip exists |
| Comparable seasons, same ruleset | partial | partial | partial | Compare flags same seed and same/mixed ruleset (`CompareScreen.tsx:61`, `130-148`; `protocol.ts:659-685`); no enterprise mix is shown |
| Machine slot only when delivered/serviceable | partial | partial | no | Capacity follows delivered, serviceable, ungrounded machines (`scheduler/capacity.ts:355-420`); equipment shows condition and out-of-service (`equipment-desk.tsx:1217-1291`); shop shows delivery lead but not slot delta (`shop-dialog.tsx:344-395`, `action-summary.ts:274-330`) |
| One-sentence unlock hint for a locked chip | partial | partial | no | Locked chores in the dock carry a reason ("Requires X", `action-dock.tsx:315-331`); no domain chip exists to lock |

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw field exists; **no** = absent.

## Gaps

- **No Enterprises strip and no Enterprise card.** The farm board is entity-only (`farm-board.tsx:481-586`), and the shop tabs are Seeds, Inputs, Animals, Equipment, Processing and People with no Land tab (`shop-dialog.tsx:8-23`) even though `buy_land` exists (`action-catalog.ts:1247`).
- **The Season card never makes its promise.** The HUD shows day, phase and rounds (`farm-summary.tsx:213-250`) and the 365-day horizon is buried in Run details (`farm-summary.tsx:330-333`), but nothing states that activating an enterprise leaves them unchanged - the prompt's central reassurance.
- **Capability truth is parked in the Integrity desk.** `domainCoverage` already carries `active`, `state` and a note per domain (`observation.ts:2967-3045`; `protocol.ts:2335-2345`) yet the Farm board never uses it.
- **No activation preview or receipt.** The action dialog previews the raw call only (`action-dialog.tsx:467-506`); no line names the domain that becomes active, the chores that appear, or "No phase or day was inserted".
- **No needs-attention surface.** A domain enabled without its supporting state throws (`active-domains.ts:109-116`) rather than producing the prompt's plain-language card and enabling action.
- **No plan panel.** `FarmPlanDeskView` exists (`desk-views.ts:60`) but nothing renders it, so "Recorded before your pivot" and an Update plan chip cannot appear.
- **Land purchase is scattered.** Auctions and parcels live in the Land desk (`land-desk.tsx:573-613`) while animals and equipment live in the Shop (`shop-dialog.tsx:158-430`); there is no single enterprise entry point.
- **No machine-slot consequence in the purchase moment.** Delivery lead is shown (`shop-dialog.tsx:352-358`, `action-summary.ts:318-327`) but not the slot it will add or when.

## Proposed UX

- **Enterprises strip (Farm board, above the farmstead cards):** one chip per domain - Crops, Livestock, Bees, Machinery, Storage, Manure, Aquaculture - with an icon, a name and a state word (Active, Available, Needs setup) plus a small capability dot. Locked chips carry a one-sentence reason with a link to the unlocking shop item.
- **Enterprise card (opens from a chip):** three blocks - "What this adds" (desk cards, chores, tools with icons), "What stays the same" (four phases, 365 days, rounds), "What it costs" (cash estimate labeled, upkeep). One primary Add button.
- **Season card:** keep the existing stamp, phase strip and round pips, and add a permanent lock line: "Enterprise changes never alter the shape of the season." It must not move when a chip activates.
- **Farm shape panel (Office > Overview or Farm desk disclosure):** one row per domain - state, capabilities enabled, capabilities present, plain verdict ("Bees are active but hive storage isn't set up"), and a Report action for a real mismatch.
- **Activation receipt:** an itemized ticket - money posted, tools unlocked, cards added, chores created - ending with "No phase or day was inserted." It stays until dismissed and is mirrored in the journal.
- **Plan card (new small panel):** the recorded plan's enterprise list and date, an "Update plan" chip when the current domain set differs, and the old plan kept as history.
- **Needs-attention card:** "Livestock is active but has no pen. Build a pen first - nothing else is charged." with the enabling action in place.
- **Primary flow:** notice a chip -> open its card -> read adds, costs and what stays the same -> confirm -> see the chip turn Active, new desk cards, the receipt and an unchanged Season card -> assign the new chores -> update the plan.

## Data and server needs

- `domains` and `domainCoverage` are already on the wire (`protocol.ts:4158-4159`, `2335-2345`); a per-domain activation verb list joining each domain to its enabling tools (`buy_livestock`, `create_housing`, `buy_machine`, `buy_land`, apiary establish) is needed for chips and cards.
- Publish the season shape as data - phase list, days per year, rounds per phase - so the Season card states a fact from the engine rather than hard-coded copy (`work-window.ts:8`, `SessionView.horizonDays` in `protocol.ts:968-1006`).
- Add plan status from `get_farm_plan_status` and the recorded plan's enterprise list so the Update chip can be computed.
- Extend activation results with `cashPostedCents`, `toolsUnlocked`, `cardsAdded`, `choresAdded`, `phaseInserted: false`, `dayInserted: false`.
- Add `buy_land` (and bees establish) to the Shop's tabs, with parcel and hive-site pickers.
- Map capability-missing and domain errors to plain copy in `language.ts`; today they fall through to a generic code sentence (`language.ts:1-39`).

## Accessibility

- Domain chips are icon + name + state word, never colour only; the state word is part of the accessible name.
- The Season card's phase pips keep text labels and a screen-reader sentence: "Day 40, morning, 5 rounds left."
- The receipt is keyboard reachable, selectable as plain text, and uses tabular figures with units ($, days, phases).
- Reduced motion: the chip appears without bounce and the Season card never animates when an enterprise activates.
- Plain copy: "tick set" is never shown; the player reads "the shape of the day".
- Keyboard: the strip is a tab list, arrows move between chips, Enter opens a card, Escape returns, and Add precedes the receipt in tab order.
- 360 px: the strip scrolls in one row with edge fades, enterprise cards stack, and Add is a 44 px target whose name includes the enterprise.

## Player mental model and learnability

- **Prerequisites:** the student knows a farm can run several enterprises at once and that a day is split into parts.
- **Likely misconception:** adding a big enterprise will slow the day down or insert a new phase; the Season card must look identical before and after.
- **First success:** buying one machine and seeing a machinery card and a slot readout while the day counter is unchanged.
- **Teaching order:** enterprise chip -> what it adds -> what stays the same -> activate -> receipt -> update plan.
- **Safe practice:** Practice mode with a cheap machine or a single hive; the irreversible land purchase waits behind a second confirmation until the receipt has been seen once.

## Usability risks

- **The Season card seems to reshuffle after activation** - prevention: pin day, phase and rounds and repeat "unchanged" in the receipt; recovery: a help note explaining that activations never insert phases.
- **A new card looks usable but is dead** - prevention: the Needs attention state and the missing seam named before the card offers an action; recovery: the card names the enabling tool.
- **A bought machine is assumed to add a slot immediately** - prevention: the preview says "slot available when delivered and serviceable"; recovery: the machinery card shows delivery day and condition.
- **The plan still shows the old enterprise mix** - prevention: an Update plan chip after every pivot, never an auto-overwrite; recovery: the old plan is labelled with its date and enterprise list.
- **A locked chip is disabled with no reason** - prevention: the one-sentence unlock hint under the chip; recovery: a link to the shop item that unlocks it.
- **The strip overflows on a phone** - prevention: one scrollable row with edge fades and the active chip kept in view; recovery: a "See all" grid one tap away.

## Emotional experience and pacing

- **Before:** curiosity with a little worry about overextending.
- **During:** the satisfaction of a purchase that fits a rhythm already understood.
- **After:** ownership and reassurance - a bigger farm, the same day.
- **Peak and ending:** the peak is the first morning after activation, when the new chores appear inside the familiar phase sequence; the ending is a plan consciously re-baselined. Remove the anxiety that the game changed underneath the player.

## Juice and feedback moments

- **Enterprise chip activates** (level 2): the chip fills, new cards settle in under the strip, and the Season card stays perfectly still; reduced motion: instant appearance with a 120 ms highlight; sound: soft latch, opt-in.
- **First chore from the new enterprise** (level 2): the crew line appears with its enterprise tag and settles on assignment; reduced motion: static tag; sound: none.
- **Same-rhythm comparison** (level 3, earned): two season summaries side by side with identical day counts and different enterprise mixes, stamped "Same ruleset, same rhythm"; reduced motion: static stamp; sound: quiet stamp, opt-in.

## Open questions

- Should the Enterprises strip show every domain from the start as locked, or appear progressively as the student is ready?
- Does a student understand "comparable seasons" without a benchmark explanation, or does it need a one-line metaphor?
- Should the receipt prove the tick-system list is identical by name in an expandable detail, or is the "shape of the day" sentence enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Activating any enterprise changes the strip and desk cards but never the day count, phase set or rounds on the Season card.
- [ ] The activation preview states cost, new domain, new chores and what stays the same before confirm.
- [ ] A domain with a missing capability seam shows a plain-language Needs attention state, never a working-looking dead card.
- [ ] A recorded farm plan is not silently invalidated by a pivot; the UI offers an explicit update and keeps the old plan visible.
- [ ] Two seasons with different enterprise mixes under the same ruleset show the same season length and phase structure.
- [ ] The chip's state word is text, not colour, and a locked hint is one sentence.
- [ ] Add is disabled with a visible reason when a pen or hive site is missing, and enabled once the picker holds a valid value.
- [ ] The activation receipt names the money posted, tools unlocked, cards added and "No phase or day was inserted".
- [ ] A 360 px render of the strip and the enterprise card has no horizontal overflow.
- [ ] A test would fail if activation changed the day count, phase set or rounds on the Season card.

## Core dependencies (out of scope)

- The engine owns domain resolution from state presence and the fixed tick-system list (`active-domains.ts:11-35`); the UI only displays them.
- The per-domain capability report is already engine-published (`active-domains.ts:126-152`) but has no per-domain activation verb map; that join is server work.
- Season length, phase windows and round budgets are engine constants; the UI must not imply they are configurable.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
