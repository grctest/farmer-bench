# Domain activation tick set - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/extra-prompts/interaction/01-domain-activation-tick-set-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The two halves of the prompt exist as separate, real projections: `TurnContext.domains` publishes the active enterprise set derived from state (`src/_elysia/app/src/protocol.ts:4737-4738`), the Farm desk renders an "Active domains" disclosure (`src/_astro/src/components/game/farm-desk.tsx:482, 624-638`), and the day clock publishes the four phases, the horizon and the round budget from the session (`src/_astro/src/components/game/day-clock.tsx:25-51`). Shops really buy livestock, hives, machines and land. What is missing is the connective tissue the player needs: no chip strip with Active/Available/Needs setup words, no Enterprise card that says "what this adds / what stays the same", no activation receipt line "No phase or day was inserted", and no Farm shape panel with a plain-language verdict. A player can verify the season is unchanged only by comparing two separate readouts themselves.

## What the prompt asks for

- **Grow the enterprise set honestly:** activating livestock, bees, machinery or land adds cards and chores because the state exists, not because a flag was flipped.
- **Keep the day stable:** four phases, round budgets and a 365-day season read identically before and after activation.
- **Keep seasons comparable:** two runs under the same seed and ruleset stay comparable with different enterprise mixes.
- **Validate before running:** a newly active domain is checked for supporting state; a missing piece is a plain warning, not a silent no-op.
- **Teach the trade-off:** the student sees chores, cash and attention before paying.
- **Protect the plan:** a pivot never silently invalidates the recorded whole-farm plan.
- **Surfaces:** Enterprises strip, Enterprise card, Season card, Farm shape panel, activation receipt, journal line, plan chip.
- **Feedback:** preview names cost, domain, new chores and the unchanged season; receipt keeps "No phase or day was inserted".
- **Accessibility:** chips are icon + word, phase pips have a screen-reader sentence, no jargon like "tick set", 360 px scroll row, 44 px Add.
- **Progression:** crops only -> livestock/machinery -> bees/storage -> manure/aquaculture, with a Season card always visible.

## Current UX support

Legend: **yes** = the surface carries the requirement; **partial** = a fragment or raw data exists; **no** = absent. "AI cockpit" = what the agent can call or read through tools and `TurnContext`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Enterprises strip with state words | no | no | no | The Farm desk has a collapsed "Active domains" list only (`src/_astro/src/components/game/farm-desk.tsx:624-638`); `context.domains` is a bare string array (`src/_elysia/app/src/protocol.ts:4737-4738`) |
| Enterprise card: what it adds / what stays the same | no | no | no | Shop cards show species housing/cycle/units and machine prices (`src/_astro/src/components/game/shop-dialog.tsx:337-380, 500-575`); no domain or season line in the summary (`src/_astro/src/game/action-summary.ts:466-484`) |
| Season card: day, phase pips, rounds, 365 horizon | partial | partial | partial | Day clock state publishes phase, day, horizon and remaining days, and the sleep dialog clamps to the horizon (`src/_astro/src/components/game/day-clock.tsx:25-51, 58-78`); the season ribbon shows position (`src/_astro/src/components/game/season-journey.tsx:13-40`) |
| Activation preview names cost, domain, new chores | partial | partial | partial | ActionDialog has Details -> Review -> Receipt (`src/_astro/src/components/game/action-dialog.tsx:115, 474-506`); previews carry price and cash after but no domain or chore line (`src/_astro/src/game/action-summary.ts:230-318`) |
| Receipt says "No phase or day was inserted" | no | no | no | The receipt stage renders a generic ToolReceipt (`src/_astro/src/components/game/action-dialog.tsx:1043-1090`) with no season-unchanged line |
| Farm shape panel with capabilities per domain | partial | no | partial | `DomainCoverageView` has state, note, tools and levers per domain (`src/_elysia/app/src/protocol.ts:2510-2536`), rendered only in Integrity (`src/_astro/src/components/game/integrity-desk.tsx:326-448`) |
| Missing capability shown as Needs attention | partial | no | no | Domain alerts fire only when an enabled capability's state is absent (`src/_astro/src/components/game/integrity-desk.tsx:356-365`); there is no per-enterprise attention state on the Farm board |
| Plan chip after a pivot, old plan kept | partial | partial | partial | The plan panel has a version/revision badge (`src/_astro/src/components/game/finance-desk.tsx:698-828`); no stale-by-activation warning exists (`src/_astro/src/game/farm-plan-panel.ts:18-31`) |
| Two seasons comparable under the same ruleset | partial | partial | no | Compare aligns NAV and cash and flags seed/ruleset (`src/_astro/src/islands/CompareScreen.tsx:123-204`); no enterprise-mix or phase-structure column |
| Bounded pickers for herd/hive/machine/land | partial | partial | partial | Species and machinery are served selects (`src/_astro/src/game/entity-options.ts:196-202`); `head` has min 1 but no max (`src/_astro/src/game/action-fields.ts:600-606`) |
| Plain copy, no "tick set" | partial | partial | no | Tool labels are humanised (`src/_astro/src/game/tool-labels.ts:62-94`); no activation copy says "shape of the day" |
| Journal line for each activation | no | no | no | The journal groups by day/phase (`src/_astro/src/components/game/journal-panel.tsx:314-320`) and `FarmDelta` has cash/inbox/alerts/deadlines only (`src/_astro/src/game/feedback.ts:5-22`) |
| Accessible chips and 360 px strip | no | no | no | The disclosure is a plain chip list with no tab-list arrows or state words (`src/_astro/src/components/game/farm-desk.tsx:624-638`) |
| Worker chores grouped by new enterprise | partial | no | partial | The crew panel lists workers and fatigue (`src/_astro/src/components/game/workforce-panel.tsx:104-146`), not chores tagged by enterprise |

## Gaps

- **[Critical] The Activate -> season-unchanged link is not projected.** `context.domains` is an array of active domain names (`protocol.ts:4737-4738`) and the day clock is derived from the session (`day-clock.tsx:25-51`), but no view joins them. The prompt's central reassurance - the day count, phases and rounds are identical before and after - has to be assembled by the player from two places.
- **[Critical] No activation receipt line.** The receipt stage is generic (`action-dialog.tsx:1043-1090`) and `receiptLinesFromDetails` only reads settled detail primitives (`action-dialog.tsx:984-1012`). "No phase or day was inserted" cannot appear.
- **[High] There is no Enterprises strip.** The Farm desk's disclosure is a collapsed details element listing domain names with the note "only active domains are published; inactive ones are not" (`farm-desk.tsx:624-638`). There are no Available or Needs setup chips and no unlock hints, so a new player sees one chip and no path to the next.
- **[High] No Enterprise card or Farm shape panel.** Shop cards describe products (`shop-dialog.tsx:337-380, 500-575`), not what a domain adds or which capability is missing. The capability report exists but is 30 tabs away in Integrity (`integrity-desk.tsx:326-448`), with a note that some values are unpublished.
- **[High] The plan is not joined to activation.** `farmPlanAlerts` reports only unfiled and amended plans (`src/farmbench/engine/farm-plan.ts`); the panel has no active-domain read (`finance-desk.tsx:698-828`), so an "Update plan" chip after a pivot never appears.
- **[Medium] The bounded inputs are partial.** `head` has `min: 1` only (`action-fields.ts:600-606`); bee colony id is optional text; land purchase is irreversible but the receipt has no plan acreage line (`action-summary.ts:466-484`).
- **[Medium] No activation journal line.** `FarmDelta` has no domain field (`feedback.ts:5-22`), so the journal cannot say "Livestock added - the season still runs 365 days in four phases".
- **[Medium] The chip list fails the mode standard.** No tab-list keyboard path, no state word, no "See all" and no 360 px edge fades (`farm-desk.tsx:624-638`); targets in this area are `size="sm"`.

## Proposed UX

- **Enterprises strip on the Farm board.** A single row of chips (Crops, Livestock, Bees, Machinery, Storage, Manure, Aquaculture) with icon + name + `Active / Available / Needs setup` and a small capability badge. It is a tab list: arrows move, Enter opens the card, Escape returns. The active chip is kept in view; at 360 px the row scrolls with edge fades and a "See all" grid one tap away.
- **Enterprise card.** A panel with three blocks: "What this adds" (desk cards, chores, tools), "What stays the same" (four phases, 365 days, round budget), and a cost preview with cash after. One Add button whose accessible name includes the enterprise. A Needs setup card names the missing pen or hive site and offers the enabling action in the same dialog.
- **Season card pinned beside the strip.** Reuse the day clock data (`day-clock.tsx:25-51`): day N of 365, phase pips with text labels, rounds left, and a lock line "Enterprise changes never alter the shape of the season." It must not animate when an enterprise is added.
- **Activation preview and receipt.** In ActionDialog's Review stage, add a domain block beside the engine's settlement preview: cost, domain activated, chores added, and the Season card's day/phase/rounds side by side. The receipt repeats "No phase or day was inserted" and the tools/cards added (`action-dialog.tsx:474-506, 1043-1090`).
- **Farm shape panel.** One row per active domain from `DomainCoverageView` (`protocol.ts:2510-2536`) with state, capabilities enabled/present and a plain verdict such as "Bees are active but hive storage isn't set up". A Report action files a finding through the existing FindingsCard (`integrity-desk.tsx:1153-1212`).
- **Plan chip.** When the recorded plan's enterprise list and `context.domains` disagree, show "Recorded before your pivot" with the old list and an Update plan action that keeps the old plan as history (`finance-desk.tsx:698-828`).
- **Journal and empty state.** Add a domain line to the activation receipt and journal; show "No extra enterprises yet. Your farm starts with crops..." when only crops are active.

## Data and server needs

- `context.domains` (`protocol.ts:4737-4738`) is the correct active source; do not infer activation from records. The engine derives domains from state presence (`src/farmbench/engine/active-domains.ts`), which is out of scope.
- The strip needs an `available` and `needsSetup` set with a one-sentence unlock hint per domain; these are not in `TurnContext` today. The capability report (`protocol.ts:2510-2536`) is the nearest source but covers only active domains and state presence.
- The preview needs a `domainDelta` and `choresAdded` block on `PreviewResult`/`ToolReceiptCall`; the current summary has no domain field (`action-summary.ts:466-484`; `action-dialog.tsx:984-1012`).
- The receipt needs an explicit "shape unchanged" line with day, phase count and rounds from the same tick as the activation; `ContextBuiltAtView` supplies day/phase/tick (`protocol.ts:4675-4679`) but not phase count.
- A per-domain capability verdict ("enabled"/"present"/"needs attention") must be published by the engine; the current report's note field is free text (`protocol.ts:2510-2536`).
- Redaction: domain names are safe; do not publish internal registry ids or capability codes as player text.

## Accessibility

- Chips are icon + name + word, never colour only; the state word must be in the accessible name, e.g. "Livestock, Needs setup". Today the list has no state word (`farm-desk.tsx:624-638`).
- The Season card's pips carry text labels and a sentence "Day 40, morning, 5 rounds left"; the day clock already computes these values (`day-clock.tsx:42-51`) but does not emit a screen-reader sentence.
- The receipt is plain selectable text with tabular figures and units (days, phases, $); the current receipt is a component tree (`action-dialog.tsx:1043-1090`), so keep its text readable.
- Reduced motion: the chip appears without bounce and the Season card never animates on activation; the juice module already gates Guided Farm to level 2 and Manual/AI lower (`src/_astro/src/game/juice.ts:6-16, 18-34`).
- Keyboard: the strip is a tab list with arrows, Enter and Escape; Add precedes the receipt in tab order. 360 px: the strip scrolls in one row without page overflow and Add is a 44 px target whose name includes the enterprise. Axe cleanliness is `unverified static` until run.

## Player mental model and learnability

- **Prerequisites:** the student knows a farm can run several enterprises at once and that a day is split into parts; the day clock teaches the parts (`day-clock.tsx:25-51`).
- **Likely misconception:** adding a big enterprise will add a phase or slow the day. The pinned Season card, unchanged in the receipt, is the correction.
- **First success:** buying one machine, seeing a new machinery card, and watching the day counter stay put.
- **Teaching order:** chip -> what it adds -> what stays the same -> activate -> receipt -> update plan.
- **Safe practice:** the session-start practice flag (`src/_astro/src/islands/PlayScreen.tsx:501-507`) can host a cheap machine or single hive; land stays behind a second confirmation until the receipt has been seen once.

## Usability risks

- **The Season card appears to reshuffle** - prevention: pin day/phase/rounds and repeat "unchanged" in the receipt; recovery: a help link. Today the two readouts are unlinked (`farm-desk.tsx:624-638`; `day-clock.tsx:25-51`).
- **A new enterprise card looks usable but is dead** - prevention: Needs setup before the card offers an action; recovery: the card names the missing seam. Today the shop offers the purchase regardless (`shop-dialog.tsx:337-380`).
- **A bought machine is assumed to add a slot immediately** - prevention: preview says "when delivered and serviceable"; recovery: machinery card shows delivery day. The dealer view does publish `leadTimeDays` (`protocol.ts:3386`).
- **Trust risk: the plan still shows the old enterprise mix** - prevention: an Update plan chip after every pivot, never auto-overwriting; recovery: label the old plan with its date. Today no chip exists (`farm-plan-panel.ts:18-31`).
- **A locked chip is disabled with no reason** - prevention: a one-sentence unlock hint under the chip; recovery: a link to the shop item. Today inactive domains are simply omitted (`farm-desk.tsx:636-638`).
- **The strip overflows on a phone** - prevention: one scrollable row with edge fades and the active chip in view; recovery: "See all" one tap away.
- **Missing capability reads as healthy** - prevention: "Needs setup" with the missing piece named; recovery: Farm shape report. The capability report prints free-text notes only (`protocol.ts:2510-2536`).

## Emotional experience and pacing

- **Before:** curiosity with a little worry about overextending; the preview carries the cost and the chore list.
- **During:** the satisfaction of a purchase that fits a rhythm already understood; decision surfaces stay quiet (level 1).
- **After:** ownership and reassurance - a bigger farm, the same day.
- **Peak and ending:** the peak is the first morning after activation when new chores appear inside the familiar phase sequence; the ending is a consciously re-baselined plan. Remove the anxiety that the game secretly changed underneath the player.
- **Feeling to remove:** suspicion that the clock is rigged by a purchase.

## Juice and feedback moments

- **Enterprise chip activates** (level 2): the chip fills, new cards settle under the strip, the Season card stays perfectly still; reduced motion: instant appearance with a 120 ms highlight; sound: soft latch, opt-in.
- **First chore from the new enterprise** (level 2): a crew line appears with its enterprise tag and settles on assignment; reduced motion: static tag; sound: none. The crew panel currently shows workers and fatigue only (`workforce-panel.tsx:104-146`).
- **Same-rhythm comparison** (level 3): two season summaries side by side with identical day counts and different enterprise mixes, stamped "Same ruleset, same rhythm"; reduced motion: static stamp; sound: quiet chime, opt-in. Manual/AI cap this at 1-0 (`juice.ts:6-16`).

## Open questions

- Should the strip show all domains from the start as locked, or appear progressively? Today inactive domains are not published at all (`farm-desk.tsx:636-638`).
- Does a student understand "comparable seasons" without a benchmark explanation, or does it need a one-line metaphor? Compare currently aligns only NAV and cash (`CompareScreen.tsx:123-204`).
- Should the receipt prove the tick-system list is identical by name (an expandable detail), or is the "shape of the day" statement enough?
- Does a plan pivot need a hard gate until re-baselined, or is a persistent chip sufficient (`finance-desk.tsx:698-828`)?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. **Partial** - tools are humanised (`tool-labels.ts:62-94`), but domains are raw names.
- [ ] Every expensive or irreversible action has a preview and confirmation. **Partial** - the dialog has both stages (`action-dialog.tsx:474-506`), with no domain block.
- [ ] The result is visible in the journal/inbox and inspectable. **Unmet** - no domain line in `FarmDelta` (`feedback.ts:5-22`).
- [ ] Activation changes the strip and cards but never the day count, phases or rounds. **Unmet on the surface** - no joined view exists.
- [ ] The preview states cost, domain, new chores and what stays the same. **Unmet** - summaries carry price only (`action-summary.ts:230-318`).
- [ ] A missing capability shows Needs attention, never a working-looking dead card. **Unmet** - shop offers the purchase regardless.
- [ ] A recorded plan is not silently invalidated; Update plan is explicit and the old plan kept. **Unmet** - no stale-by-activation state (`farm-plan-panel.ts:18-31`).
- [ ] The chip state word is text and the lock hint is one sentence. **Unmet** - no state words (`farm-desk.tsx:624-638`).
- [ ] Add is disabled with a visible reason when a pen or hive site is missing. **Unmet**.
- [ ] The receipt names money, tools unlocked, cards added and "No phase or day was inserted". **Unmet** - generic receipt (`action-dialog.tsx:1043-1090`).
- [ ] No raw tool name, JSON or id appears on a player surface. **Partial** - tool labels are cleaned, domain and lot ids remain.
- [ ] At 360 px the strip and card have no horizontal overflow. **Unmet** - no strip exists.
- [ ] A test would fail if activation changed the day count, phase set or rounds. **Unmet on the client** - no assertion against a joined view.

## Core dependencies (out of scope)

- Domain resolution from state presence and the fixed tick-system list are engine-owned (`src/farmbench/engine/active-domains.ts`); the UI displays them and never flips a flag.
- A per-domain capability report must be published by the engine for the Farm shape panel to be honest; today the note is free text (`protocol.ts:2510-2536`).
- Season length, phase windows and round budgets are engine constants (`day-clock.tsx:25-51` reflects them); the UI must not imply they are configurable.
- Determinism and same-seed comparability are engine guarantees; Compare only presents them (`CompareScreen.tsx:123-204`).
- Any value the engine does not publish keeps an honest "not published" state rather than a UI estimate (`integrity-desk.tsx:300-308`).
