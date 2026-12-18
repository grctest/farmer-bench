# Fish pond - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/animals/10-fish-pond.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, with a concrete wiring defect. `PondCard` renders field, acres, fingerlings, health, survival, oxygen with bands, disease pressure, structure condition, ration text, grade, season window, late-harvest mortality estimate, water-required-today and a grow-out progress bar (`src/_astro/src/components/game/animals-desk.tsx:1488-1595`), plus Stock and Harvest buttons (`:1652-1663`, `:1640-1651`). But the card also looks for a `manage_fish_pond` action (`:1499`), and no such tool exists in the current catalog, which publishes only `get_fish_pond_status`, `stock_fish_pond` and `harvest_fish_pond` (`src/_astro/src/game/action-catalog.ts:1105-1127`). The care button therefore does not render (`:1664-1675`), leaving no player path for aeration, treatment, repair or ration correction.

## What the prompt asks for

- See the baseline: pond ids, field/acres, installed year and day, fingerlings, growth days, health, survival, ration, last care, water delivered/shortage, residue and lot ids.
- Name the trigger: overstocking, skipped care, over/under ration, drought curtailment, oxygen crash, disease pressure or an out-of-season action.
- Feel the first effect: health, survival, fingerling count, ration stamp, water shortage, a notice or the disposal ledger change visibly.
- Watch it compound: mortality under the daily rate, health decline, stalled growth and disposal debt under clear bounds.
- See it spread: field/structure, water sources, weather, harvest work orders, inventory lots, buyers and shared labour/cash.
- Find it again after the year boundary: pond condition and resale value, stocked year, growth days, residue, water stamps, mortality debt and lot grade.
- Act on a first warning naming cause, severity, ids, deadline and enabling action.
- Recover at a real cost: care, correct ration, aerate, treat, repair, wait for water, rebuild, with residual damage kept.
- Face the buyer: dead, unsaleable, immature or grade C fish are discounted or refused at every outlet.
- Reconcile fingerling/feed/care/disposal cash, inventory removal, liabilities and NAV exactly once.
- Keep stocking bounded by the per-acre cap; the three-way ration defaults to `plan`; no pond id is typed or used as a label.
- Keep harvest weight an estimate until the fish ticket; a missing oxygen reading is "not measured", never 100%.

## Current UX support

Legend: yes = a dedicated player surface exists today; partial = reachable through a generic form, read-only gauge or shared component; no = nothing in the dashboard reads or lets the player do it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pond header: field, acres, fingerlings, growth day, health | yes | partial | no | `PondCard` `src/_astro/src/components/game/animals-desk.tsx:1509-1517`; grow-out progress `:1617-1627` |
| Water card: litres delivered vs need, shortage %, drought note | no | partial | no | only "Water required today" and "delivered water is not published" `animals-desk.tsx:1629-1638` |
| Oxygen card: %, alert threshold, aeration with cost | partial | no | no | oxygen % with bands `animals-desk.tsx:1518-1530`; no aeration action in `action-catalog.ts:1105-1127` |
| Disease card: pressure %, threshold, treatment | partial | no | no | disease pressure % `animals-desk.tsx:1531-1541`; no treatment verb |
| Ration card: `plan`/`under`/`over` with effects | partial | no | no | ration shown as text only `animals-desk.tsx:1545-1547`; care action missing `:1499`, `:1664-1675` |
| Stocking: per-acre cap, remaining allowance, season window | partial | partial | no | "In season" and season window rows `animals-desk.tsx:1556-1575`; generic stock form `action-catalog.ts:1112-1117` |
| Harvest: active work order, grade thresholds, ready state | partial | partial | no | "Harvest ready" and days-to-grow-out `animals-desk.tsx:1606-1612`; `harvest-fish-pond` `action-catalog.ts:1120-1127` |
| Structure repair / residue / disposal | partial | no | no | "Structure" condition % `animals-desk.tsx:1542-1544`; no repair or disposal verb |
| Sale gate: grade multiplier, dead-stock refusal, lien guard | partial | partial | no | `saleGate` `src/_astro/src/game/herd-plan.ts:855`; `buyerComparison` `src/_astro/src/game/lot-quality.ts:345`; no lien guard surface |
| Lot grade persisted and itemised | yes | partial | no | "Grade (persisted)" `animals-desk.tsx:1548-1555`; lot table `src/_astro/src/components/game/storage-desk.tsx:847-869` |
| Late-harvest mortality estimate | yes | partial | no | `lateHarvestMortalityEstimatePct` row `animals-desk.tsx:1586-1594` |
| Work orders / crew / skipped care | partial | partial | no | `WorkOrdersDesk` `src/_astro/src/components/game/work-orders-desk.tsx:77`; no care action to schedule |
| Preview + receipt with kg, grade, cost | partial | partial | no | `Stage` `src/_astro/src/components/game/action-dialog.tsx:115`; receipt `:1043-1085` |
| Year-boundary carry-over of condition/residue/debt | no | no | partial | History tab `animals-desk.tsx:2130-2135`; `carryover-plan.ts` |

## Gaps

- The care action does not exist. `PondCard` resolves `manage_fish_pond` (`animals-desk.tsx:1499`) and renders the Care button only when that action is present and prefilled (`:1664-1675`), but the catalog publishes `get_fish_pond_status`, `stock_fish_pond` and `harvest_fish_pond` only (`action-catalog.ts:1105-1127`). Aeration, treatment and repair therefore have no entry point.
- Water delivery is explicitly unpublishable on the card: "delivered water is not published; the care action is what tops the pond up" (`animals-desk.tsx:1636-1638`) - but the care action is the one that is missing.
- Ration is a text row (`animals-desk.tsx:1545-1547`), not the three-way `plan`/`under`/`over` choice with effects and `plan` as default; no picker or default is wired.
- No aeration or treatment action with a posted cost exists in the catalog (`action-catalog.ts:1105-1127`), so an oxygen or disease warning cannot be acted on from the pond card.
- The structure condition is a single percentage (`animals-desk.tsx:1542-1544`) with no repair action or damage/leak reason.
- The sale gate covers generic blocks (`herd-plan.ts:855`) but there is no lien guard or dead-stock refusal surface in `market-desk.tsx`; a dead lot could look like a C lot.
- Pond ids are printed in monospace (`animals-desk.tsx:1605`, `:1511`); the inbox renders `entry.tool` (`journal-panel.tsx:533`) despite `toolLabel` (`tool-labels.ts:66`).
- Action buttons are 28 px (`button.tsx:25`, `animals-desk.tsx:1642-1650`), below 44 px; the stock button is disabled with `title={harvest.reason}` (`:1645-1646`), a tooltip-only reason that is not reliably accessible.

## Proposed UX

**Mode presentation.** Guided Farm shows the pond card and new water/oxygen/disease cards at level 2, with a level-3 harvest ticket and a deliberately quiet level-1 mortality update; the oxygen needle never carries meaning alone. Manual keeps stock, care and harvest in schema forms at level 1 (`src/_astro/src/game/action-catalog.ts:1112-1127`), with bounded numbers and inline reasons rather than pond-life animation. The AI cockpit exposes pond calls, deltas and rejected codes through status and log lines (`src/_astro/src/islands/AIScreen.tsx:87`, `:245-247`, `:253`) with cancel (`:406`), at juice 0-1 and no celebration of a good grade. The autonomy label persists (`src/_astro/src/components/game/farm-summary.tsx:299`, `:303`).

- **Entry and header:** Animals desk → Fish ponds card (`PondCard`) → pond detail. Header shows field and acres, fingerlings, growth day, health, survival and residue, with a "Harvest ready" or "N days to grow-out" badge (`animals-desk.tsx:1606-1612`).
- **Water card (new, beside oxygen):** litres required today against per-acre need, delivered litres or "not delivered", shortage percentage and the drought note. "Top up water" is a priced one-tap action ending on a receipt with the delivered litres and shortage after.
- **Oxygen card (new):** oxygen percentage, alert band in words, a trend line and "Aerate" with its cost in the button label; the receipt posts the cost and oxygen after.
- **Disease card (new):** pressure percentage, alert band and "Treat" with product and withdrawal; disabled options stay visible with reasons (`action-inputs.tsx:221-223`).
- **Ration card (reuse the action dialog):** the three-way `plan`/`under`/`over` control with each effect shown, `plan` as default, and a bounded number with unit chips (`action-inputs.tsx:33-56`). Fix the missing care action first (see Core dependencies - a catalog/tool addition is needed).
- **Stocking and harvest (reuse existing verbs):** "Stock" shows fingerlings × price, the remaining per-acre allowance and the season window before commit, and is disabled outside the window with the window in text, not only a tooltip. "Harvest" requires an active work order chosen from the pond's own orders; a missing order names the next step.
- **Sale gate (reuse `SaleGateBanner`, `buyerComparison`):** grade multiplier, dead-stock refusal in words with a Dispose action, immature and grade-C discounts, and the lien guard as an ordered block with remedy.
- **Records and plan queue:** stage care → aerate → treat → harvest; a skipped care day appears as a missed task in `WorkOrdersDesk`. No new desk is required, but a care tool must be published (below).

## Data and server needs

- Session GET publishes `session.view()`, `latestTurnContext()` and `currentInbox()` (`src/_elysia/app/src/routes/sessions.ts:58-65`); preview and history routes exist (`:144-159`, `:182`). The UI needs per-pond projection of: installed year/day, fingerlings, growth days, health, survival, ration stamp, last care, litres required/delivered and shortage, oxygen %, disease pressure, residue, structure damage reason, season window, per-acre stocking cap and remaining allowance, active work orders, lot grade and lien guard.
- Publish the missing care/aerate/treat/repair capability from the engine through the tools endpoint (`sessions.ts:163`) and action catalog; the client cannot invent a verb.
- Publish a harvest estimate (kg, grade) and a settled fish ticket with grade multiplier and dead-stock disposal; `lot-quality.ts` already models grade discount and moisture (`:57-156`) but not a fish lien guard.
- Keep raw ids in technical details; use `toolDisplayName` (`tool-labels.ts:80`) for inbox rows instead of `entry.tool` (`journal-panel.tsx:533`).
- Server redaction covers provider keys and provenance (`src/_elysia/app/src/redact.ts:26-45`, `:47-74`); preserve the autonomy label (`farm-summary.tsx:299`, `:303`).

## Accessibility

- Keyboard: pond card → action → confirm; dialog focus trap and Escape discard (`action-dialog.tsx:76`, `:264`).
- Oxygen, disease, water, residue and grade are icon + text; oxygen is a percentage with the alert band in words.
- Numbers in litres, acres, %, days and dollars with `tabular-nums` (`animals-desk.tsx:970-973`); a missing oxygen reading says "not measured", never 100%.
- 44 px targets are not met by `size="sm"` (28 px, `button.tsx:25`); stock, harvest and aerate buttons need 44 px. Disabled reasons must be visible text, not only `title` (`animals-desk.tsx:1645-1646`).
- At 360 px the pond card and sale gate stack; `LineTable` (`animals-desk.tsx:908`) needs a one-column fallback.
- Reduced motion: oxygen gauge settles instantly; no flashing on mortality; ARIA live receipt remains (`action-dialog.tsx:1065`).
- Axe-clean with stocking and harvest dialogs open; "Aerate" accessible name includes its cost.

## Player mental model and learnability

- **Prerequisites:** fish need oxygen, water, feed and space; a harvest needs a work order.
- **Likely misconception:** "a pond is a set-and-forget asset." The pond card shows oxygen, disease and survival moving daily, so the slope is visible.
- **First success:** a first harvest with a good grade.
- **Teaching order:** stock → care/ration → water → oxygen → disease → harvest → sale → season carry-over.
- **Safe practice:** Practice mode; aeration and harvest are previewed; a refused sale does not end the run.

## Usability risks

- **A pond is stocked out of season** - prevention: stock button disabled with the season window in visible text; recovery: wait, fingerlings kept.
- **An oxygen dip is missed** - prevention: oxygen card shows trend and alert band; recovery: aerate at a cost.
- **Dead fish are sold as grade C** - prevention: sale gate refuses dead stock in words with Dispose; recovery: dispose from the same receipt.
- **Trust risk: harvest weight is an estimate until the sale settles** - prevention: label it; recovery: fish ticket shows final weight and grade.
- **Care action silently absent** - prevention: surface care/aerate/treat buttons with costs; recovery: if not published, show "unavailable from the engine" rather than a dead card.
- **Disabled stock button with tooltip-only reason** - prevention: render the season window as text under the control (`action-inputs.tsx:221-223`); recovery: wait and read the reopening day on the pond card.

## Emotional experience and pacing

- **Before:** calm ownership.
- **During:** the daily check, then an oxygen or disease card that demands action.
- **After:** satisfaction at a harvest, or acceptance of a loss with the mortality cause named.
- **Peak and ending:** harvest day is the peak; the settlement ticket is the ending. Remove waiting without removing the water's pace.

## Juice and feedback moments

- **Stocking** (level 2): fingerlings settle into the pond and count posts; reduced motion: static count; sound: water, opt-in.
- **Aeration** (level 2): oxygen needle rises; reduced motion: final number; sound: aerator hum, opt-in.
- **Harvest** (level 3): net weight and grade land on one ticket; reduced motion: final ticket; sound: quiet.
- **Mortality** (level 1): survival number drops and disposal cost posts; reduced motion: static number; sound: none.

## Open questions

- Should a pond be a one-season asset or carry over, given the card already publishes stocked year and days past maturity?
- How visible should disease pressure be without treatment, and at what threshold?
- Should the lien guard appear in the standard ruleset or only a realism one?
- Is a tooltip-only disabled reason acceptable for the stock button on touch devices?

## Acceptance criteria

- [ ] A student can stock, care, aerate, treat and harvest without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and confirmation (`action-dialog.tsx:115`).
- [ ] Results appear in journal/inbox and are inspectable (`journal-panel.tsx:129`).
- [ ] Stocking above the per-acre cap is refused with a visible reason.
- [ ] Water shortage raises stress and mortality and is visible.
- [ ] Oxygen below alert triggers a notice and aeration is a paid recovery.
- [ ] Disease above alert triggers a notice and treatment is a paid recovery.
- [ ] Harvest requires an active work order and dead fish are refused at sale.
- [ ] Grade multiplier applies at every outlet and cannot be relabeled.
- [ ] Pond condition, residue and disposal debt survive the year boundary.
- [ ] Ration control is three-way with effects shown and `plan` default; field picker totals capital cost.
- [ ] Harvest receipt shows kg and grade; dead-stock sale refused with dispose path.
- [ ] Pond desk at 360 px has no horizontal overflow and 44 px targets.

## Core dependencies (out of scope)

- Mortality, growth, oxygen and disease models are engine calibration; the UI displays them and never derives thresholds.
- Stocking caps, season windows, grade multipliers and the sale/lien guard are engine/catalog truth.
- A care/aerate/treat/repair tool must be published by the engine and catalog; translating a missing `manage_fish_pond` into a player action is not a client-only fix.
- Settlement and NAV are engine settlement; the UI reconciles receipts only. Year-boundary carry-over depends on engine persistence; unpublishable values stay unavailable.
