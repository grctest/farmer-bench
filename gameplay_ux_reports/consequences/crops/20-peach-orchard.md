# Peach orchard block - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/20-peach-orchard.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Perennials desk is a real surface: `blockPlan` reads age, chill hours, crop load against an engine target, NAV/resale and bearing status, and a `WorkWindowStrip` draws care windows. But the peach-specific contract is missing — the early thin (90–150) is not flagged as earliest, the thin dialog has no bounded day or 60% load preview, the harvest control is matched by a generic `/harvest/i` regex, and the fruit-lot panel shows only id/product/quantity/value/grade, with no lien, buyer reply, cold-chain note or disposal. The notable new finding is a hard-coded copy bug: the block hub tells every perennial block "first fruit in year 4 or later", which is false for peach (year 3), cherry (year 5) and strawberry (year 1).

## What the prompt asks for

- Scene: acres, training system, age, load against 60%, prune and thin stamps, four yield slots, structure resale, cash and NAV.
- Failures to make legible: prune outside 350–60, thin outside the early 90–150 window, overload, bloom frost, a skipped bearing year, a bruised-lot relabel, a lien and a removal.
- First mark: a stamp, load, record, fruit lot, structure condition and ledger line — a notice alone is not a mark.
- Stacking: ×0.85 unpruned, the overload term, the 0.12 biennial correction and the age term, clamped to 0.6–1.2.
- Reach: structure NAV, owner hours, other blocks, the `FRUIT-<fieldId>-<year>` lot, liens and the next crop.
- Carry-over: stamps, up to four records, age, condition, resale and an unharvested year.
- Timely notices: overdue prune or thin, the window, block id and severity after 30 days, with the enabling tool.
- Repair at a price: prune, thin, harvest, sell, repair or remove once.
- Gates: refused grades stay refused, liens block sales, disposal costs money.
- A bounded wrap-aware thin day with a previewed load change, units on load/chill/pounds/dollars, and an in-dialog receipt for each care action.
- A disabled action whose reason is written in text, and a missing yield slot that reads "no harvest yet", not zero.

## Current UX support

Legend: yes = named surface; partial = generic value/action; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Peach card: age, bearing, load vs 60%, chill, structure, lien | partial | partial | no | `blockPlan` reads age/chill/load/NAV/bearing `src/_astro/src/game/perennial-plan.ts:207-347`; no lien chip on the card |
| Early thin window flagged as earliest with a countdown | no | partial | no | `windowAlerts` `src/_astro/src/game/perennial-plan.ts:460`; `WorkWindowStrip` `src/_astro/src/components/game/work-window-strip.tsx:15`; no "earliest" flag |
| Wrap-aware prune/thin day picker with load preview | no | partial | no | Strip is a static `role="img"` bar `work-window-strip.tsx:46`; no day input in the care dialog |
| Load vs 60% with overload direction in text | partial | partial | no | `cropLoad` vs engine target and overload warning `perennial-plan.ts:260-293`; card copies engine target, not a named 60% |
| Four yield slots with advisory entries marked | partial | no | no | `vintageTimeline` `src/_astro/src/game/perennial-plan.ts:403`, shown as the last five year records `src/_astro/src/components/game/perennial-desk.tsx:402-424` |
| Structure condition, resale and removal preview | partial | partial | no | NAV/resale line `perennial-plan.ts:299-305`; remove is a generic action |
| Bloom frost card with the risk gate | no | partial | no | Weather strip `src/_astro/src/components/game/weather-strip.tsx`; no block frost gate |
| Fruit lot: grade, pounds, book value, lien, buyer reply | partial | partial | no | `fruitLots` reads product/quantity/unit/grade/valueCents only `perennial-plan.ts:431-457`, rendered at `perennial-desk.tsx:496-530` |
| No cold-chain control shown | yes | n/a | n/a | No cooler surface exists; nothing invents one |
| Refused/liened lot cannot be sold; disposal posts once | no | partial | no | Lien/refusal copy `src/_astro/src/game/language.ts:131-136,327-332`; `fruitLots` has no lien or dispose verb |
| Harvest bound to the perennial block | no | partial | no | Desk finds harvest by `/harvest/i` over toolName+label `perennial-desk.tsx:551-552` |
| Owner-hour capacity card (4/2/2/3/2) and crew view | partial | partial | no | Workforce panel `src/_astro/src/islands/GameScreen.tsx:1107-1121`; no per-block owner-hour cap |
| In-dialog receipt with posted stamp | partial | yes | no | Generic receipt stage `src/_astro/src/components/game/action-dialog.tsx:1043,1129`; no stamp line |
| Correct bearing year stated on the card | no | no | no | Hard-coded "first fruit in year 4 or later" `perennial-desk.tsx:632` |

## Gaps

- The early thin window is not distinguished. `windowAlerts` (`perennial-plan.ts:460`) and `WorkWindowStrip` (`work-window-strip.tsx:15`) draw windows generically; nothing marks 90–150 as the earliest on the farm or adds a countdown beside the care button.
- The strip is a static `role="img"` bar (`work-window-strip.tsx:46`) with a text line (`:68`) — no bounded day picker, no wrap-aware arrow stepping, and no load preview in the thin dialog.
- Load is read from the engine target (`perennial-plan.ts:269-293`), not a named 60%; if the engine does not publish that target, the player sees no number to aim at. The "overload lowers the harvest factor" direction is stated (`:287`) but not tied to a grade estimate.
- Harvest opens the first action whose tool name or label matches `/harvest/i` (`perennial-desk.tsx:551-552`), so a peach block can open an annual harvest tool instead of the perennial one.
- Yield history is the last five year/vintage records (`perennial-desk.tsx:402-424`), not four graded slots with advisory entries marked.
- The fruit-lot projection reads only id/product/quantity/unit/grade/valueCents (`perennial-plan.ts:431-457`); there is no lien, buyer reply, refusal code, book value, haircut or dispose verb, though lien/refusal copy exists (`language.ts:131-136,327-332`).
- The block hub hard-codes "first fruit in year 4 or later" (`perennial-desk.tsx:632`), directly wrong for peach's year 3 — a trust-breaking statement on the very card meant to teach the bearing wait.
- Prune/thin stamps and the biennial/age factor stack have no surface; `blockPlan` shows no stamp list.
- A disabled prune/thin states no reason in text; availability is a greyed action in the ribbon (`field-desk.tsx:468-477` pattern).

## Proposed UX

- **Entry:** Perennials desk → Peach block card; reuse `blockPlan`'s existing lines (`perennial-plan.ts:184-347`) rather than a new desk.
- **Peach card:** age, "juvenile — first crop in year 3" or bearing, load against the published target (name 60% when the engine publishes it), chill hours toward 800, structure condition, lien chip and the early-window banner. Replace the hard-coded year-4 copy (`perennial-desk.tsx:632`) with `yearsToBearing` from `perennial-plan.ts:308-336`.
- **Early-window banner:** keep `WorkWindowStrip` for the 350–60 prune and the 90–150 thin, but mark the thin as "earliest on the farm" with its own countdown in text. Make the strip keyboard-focusable with arrow stepping.
- **Prune/thin dialogs:** a wrap-aware day control defaulted to a legal day, the 60% target load, a bounded target percent and a live load+grade estimate. Owner hours left and per-acre cost sit beside Confirm; each ends in a receipt with the posted stamp (`action-dialog.tsx:1043,1129`).
- **Bloom frost card:** name the frost risk and the window; invent no cover.
- **Yield slots:** four records with advisory entries excluded and marked, sourced from `vintageTimeline` (`perennial-plan.ts:403`).
- **Fruit lot card:** grade, pounds, book value, lien chip, buyer reply and two verbs — Sell and Dispose — plus an explicit "no cold-chain storage; sell promptly" note.
- **Gates:** a refused lot stays selected and offers Dispose; a liened lot names "Release lien or wait" in text (`language.ts:131-136`).
- **Plan queue:** stage prune → thin → harvest with the thin flagged time-critical (`plan-tray.tsx`).
- **Empty state:** "No peach block yet. Establish an orchard; peaches crop from year three."

## Data and server needs

- Publish the bearing year per block so the card can stop hard-coding year 4 (`perennial-desk.tsx:632`); `yearsToBearing` already exists in the view model (`perennial-plan.ts:308`).
- Publish prune/thin stamps, the unpruned ×0.85 factor, the biennial correction and the age factor as labelled engine values, so the card can show the stack without recomputing it.
- Add lien, buyer reply, disposal method and book value to the fruit-lot projection (`perennial-plan.ts:431-457`).
- Curate a perennial harvest action so the desk can bind by name rather than `/harvest/i` (`perennial-desk.tsx:551-552`).
- Publish per-acre cost and owner-hour capacity for the care dialogs; keep buyer grades and liens as engine truth.
- Redaction/privacy: liens and buyer replies are the player's own counterparty state; do not show another grower's terms.

## Accessibility

- Keyboard path: field list → peach card → care action → confirm; the early-window banner and thin dialog are reachable in order.
- The thin countdown is a number and a phrase ("open day 90, closes day 150"); load, pounds, dollars and hours are tabular with units.
- Overdue and juvenile states are icon plus words, never colour alone (`global.css:216`).
- At 360 px the prune dial collapses to a text range with no horizontal overflow; Thin and Harvest keep 44 px targets; axe is serious/critical clean with the thin dialog open.
- Reduced motion freezes the structure chart with no flashing on bloom frost; Escape closes the thin dialog with focus back on the card.

## Player mental model and learnability

- **Prerequisites:** thinning trades fruit count for size; young blocks do not bear; a lien can stop a sale.
- **Likely misconception:** "more peaches means more money." The card must show that load above target lowers the harvest factor.
- **First success:** thinning to target inside the early window and watching the load settle.
- **Teaching order:** establish → prune → early thin → load → bearing year → harvest → lot → lien.
- **Safe practice:** a practice block; care is previewed and the horizon note is visible.

## Usability risks

- **The early thin is missed because it looks like the others** - prevention: give it its own banner and countdown as earliest; recovery: a late thin with the penalty named.
- **Load is read as yield** - prevention: "target 60%" plus the overload direction; recovery: the thin moves the load and grade estimate together.
- **The player expects a cooler for peaches** - prevention: the fruit-lot card states there is no cold-chain storage; recovery: sell promptly or dispose.
- **A liened or refused lot is expected to pay** - prevention: the gate shows the lien and buyer minimum; recovery: clear it or dispose once.
- **The thin is disabled with no reason** - prevention: the button says "window opens day 90" or "needs 2 owner hours" in text; recovery: offer the late-thin path with its penalty.

## Emotional experience and pacing

- **Before:** the warmth of a fruit orchard and a careful plan.
- **During:** hands-on, protective work in the thinning rows.
- **After:** satisfaction at a well-spaced crop; a wince at a missed window.
- **Peak and ending:** the first bearing harvest is the peak; the block sale or removal is the ending. Remove the feeling that the short window was unfair — the countdown was visible from day one.

## Juice and feedback moments

- **Blossom opens** (level 2): the block blooms and frost risk appears; reduced motion: static bloom; sound: none.
- **Thin completes** (level 1): the load bar settles toward target and the overdue chip clears; reduced motion: final bar; sound: none.
- **First peach harvest** (level 3, earned): the fruit lot opens with its grade; reduced motion: static lot; sound: a warm low chime, opt-in (`ui-state.ts:85`). Intensity policy `src/_astro/src/game/juice.ts:11`.

## Open questions

- Should the lack of a peach cold chain be a stated gap or a designed constraint, given no cooler surface exists?
- How early should the thin warning start before day 90, and does "earliest on the farm" help or add clutter?
- Does 60% need a visual of fruit spacing to be intuitive, and where would that live on a 360 px card?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or an id.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The three-year bearing wait and run horizon are stated before establishment.
- [ ] The early thin window is flagged and reachable before it closes.
- [ ] A skipped prune or an overload visibly lowers the harvest factor.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] Stamps, yield history and structure value survive the year boundary.
- [ ] Harvest binds to the perennial block, not a generic `/harvest/i` match.
- [ ] Thin is bounded to the early window with a previewed load change; load, chill, pounds and dollars carry units.
- [ ] At 360 px there is no horizontal overflow and axe is clean with the thin dialog open.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration (`src/farmbench/engine/perennial-blocks.ts`); the UI only displays published values.
- Owner-hour capacity, care windows and the bearing gate are engine truth.
- Buyer grades, liens and structure salvage are engine truth; there is no peach cold chain to design around.
- Any value the engine does not publish keeps an honest unavailable state rather than a UI estimate.
