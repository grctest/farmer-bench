# TMR ration - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-10-tmr-ration.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The Animals desk gives each herd a real `Ration` card: the engine publishes component names, missing components, a completeness fraction, a substitute-only flag, an `outputMultiplier`, feed-days cover and a switch-penalty clock with days left and an end day (`src/_astro/src/game/herd-plan.ts:1477-1557`; `src/_astro/src/components/game/animals-desk.tsx:578-666`). The card shows a `Ration incomplete` badge, a `Progress` ring, named missing components and a `Changing ration - production dips for N more day(s)` banner (`:625-658`), with a `Feed herd` action button (`:579-597`). What is absent is the *recipe layer*: there is no `Mix ration` or ration-builder action — the only feed action is `manage_livestock` with a fixed `action: 'feed'` (`src/_astro/src/game/action-catalog.ts:392-400`) — no component steppers, no expected-vs-actual milk/gain response card, no cost per head per day and no switch warning shown *before* confirmation. The ration id is printed raw (`animals-desk.tsx:622-624`), a direct violation of the no-ids standard.

## What the prompt asks for

- Let the player buy or mix a ration whose components are visible, not a mystery bag.
- Show ration completeness against the species' needs, naming any missing component specifically.
- Show expected gain and milk response before feeding, and compare with what actually happened after.
- Make ration switches costly for the published transition days, and prevent relabelling from dodging the penalty.
- Keep the feed lot, consumption and cost honest across the tick and the year boundary.
- Guided Farm: `Feed` card on the herd group; `Ration incomplete` chip; `Mix TMR` action in the feed barn; a milk/gain response card.
- Manual: `More tools` -> `Livestock` -> `Buy feed` / `Mix ration` / `Feed herd`; ration builder with component rows; feed inventory.
- AI cockpit: a nutrition trace with components, completeness, expected and actual performance.
- Component amounts as bounded steppers (kg/lb) defaulted from the species requirement; product picker showing on-hand and source; ration chosen by name with completeness.
- Ration card with component rows, completeness ring, missing items, expected line; switch-penalty banner; feed-lot inventory; response card; herd group card; empty state.
- Before-feed completeness/cost/expected/switch dates; on-purchase one expense and one feed lot; on-feed once-consumed lot; after-night response vs expectation; warnings; in-dialog receipt.
- Tutorials, later layers (saved ration per group, substitution, `Herd nutrition` badge), failures, crew/automation and AI reasoning.
- Accessibility: percentage plus missing names, per-head costs, chart text equivalent, keyboard component table, reduced motion, 360 px stacking and clean axe.

## Current UX support

Legend: yes = working surface today; partial = reachable but missing the decision-critical piece; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ration card / components | yes | yes | partial | `rationLines` lists components, missing and forbidden (`herd-plan.ts:1560-1578`); card renders `LineTable` (`animals-desk.tsx:660`); AI groups nutrition under animals (`decision-trace.ts`) |
| Completeness ring + missing names | yes | yes | no | `Progress` at `pct` with `aria-label Ration completeness N%` and `Missing: ...` text (`animals-desk.tsx:609-646`) |
| Buy feed / create feed lot | partial | yes | no | Generic `order_input` with product and quantity (`action-fields.ts:501-515`); Shop `feed` category (`shop-dialog.tsx:260-270`) |
| Mix TMR / ration builder | no | no | no | No `mix_ration` action; feed is `manage_livestock` with `action: 'feed'` (`action-catalog.ts:392-400`) |
| Component steppers with units | no | no | no | `manage_livestock` exposes only head/housing fields (`action-fields.ts:846-856`) |
| Feed herd | yes | yes | partial | `Feed herd` button prefills herd on the `feed` action (`animals-desk.tsx:579-597`); AI trace under animals |
| Switch penalty visible | yes | partial | no | `switchPenalty` parsed with days left and end day (`herd-plan.ts:1510-1550`); banner `production dips for N more day(s)` (`animals-desk.tsx:647-658`) |
| Switch warning before confirmation | no | no | no | The feed form has no ration or switch input (`action-fields.ts:846-856`); banner is on the read-only card |
| Expected vs actual milk/gain | no | no | no | Dairy desk shows milk tests and components only (`dairy-desk.tsx:228-263`); no response card |
| Cost per head per day | no | no | no | `feedValueCentsPerKg` is parsed (`herd-plan.ts:1499`, `:1521`) but not rendered in the ration card |
| Feed lot inventory | partial | partial | no | Generic inventory/product records (`shop-dialog.tsx:94-96`, `inventory` action `action-fields.ts:1040`); no lot picker for feeding |
| Empty state | yes | partial | no | `No ration recorded yet. Feed this herd or mix a TMR to record one.` (`animals-desk.tsx:598-606`) |
| No ids on player surfaces | no | partial | no | `ration.rationId` printed raw (`animals-desk.tsx:622-624`) |
| In-dialog receipt | partial | partial | no | Generic `ReceiptStage` (`action-dialog.tsx:1043`) with no lot/cost lines |
| Units / accessibility | partial | partial | no | `Progress` has an accessible name (`animals-desk.tsx:633-637`); TMR glossary (`glossary.ts:228`) |

## Gaps

- **No ration builder.** The only feeding tool is `manage_livestock` with `action: 'feed'` and no recipe inputs (`action-catalog.ts:392-400`, `action-fields.ts:846-856`); the card says "mix a TMR" but no such action exists in the current catalog.
- **No component steppers or on-hand/source picker.** `manage_livestock` has only `head`, `headCount`, `head_count` and `housing` (`action-fields.ts:846-856`); no kg/lb amounts, no `productId` options joined to the builder.
- **No expected-vs-actual response.** `RationReadout` carries `outputMultiplier` (`herd-plan.ts:1494`, `:1518`) but there is no expected milk/gain line before feeding and no evening comparison card; the Dairy desk publishes test facts only (`dairy-desk.tsx:228-263`).
- **Switch penalty is read-only.** The banner appears on the herd card (`animals-desk.tsx:647-658`) but the feed form cannot warn before confirmation, and there is no `Postpone` path.
- **Cost per head is parsed but hidden.** `feedValueCentsPerKg` and `rationOutputDebitPct` are in the view model (`herd-plan.ts:1499-1501`, `:1521-1522`) but not in `LineTable` (`animals-desk.tsx:660`).
- **Raw ration id.** `ration.rationId` is printed (`animals-desk.tsx:622-624`) despite the no-ids standard.
- **Feed lot not identified at feed time.** The `feed` action has no `lotId` input (`action-fields.ts:846-856`); "lot already consumed" cannot be represented pre-commit.
- **AI trace lacks detail.** No component/completeness/expected payload is published to the cockpit.

## Proposed UX

- **`Feed` card on the herd group (reuse it):** keep the completeness `Progress`, missing-component text, substitute-only badge and switch banner (`animals-desk.tsx:609-658`); replace the raw ration id with the ration's name; add the expected line `Expected: +N L/head/day · $X/head/day` labelled `estimate` from `outputMultiplier` and `feedValueCentsPerKg` (`herd-plan.ts:1494`, `:1499`).
- **Ration builder (one shell, reusing `ActionDialog`, `action-dialog.tsx:115`):** if the engine exposes a mix tool, open `More tools` -> `Livestock` -> `Mix ration` with a component table (`components/ui/table.tsx`) of bounded kg/lb steppers defaulted from the species requirement, a component picker showing on-hand and source (`entity-options.ts:193-195`), and a live completeness ring that fills as components are added. If no mix tool exists, state that plainly under **Core dependencies** rather than inventing one.
- **Feed flow:** `Feed herd` (`animals-desk.tsx:579-597`) opens the shared form with a ration picker *by name with completeness*, a feed-lot picker by quantity/age/cost (no id), and a deal block: completeness, cost per head per day, expected milk/gain and any switch penalty with dates, all before confirmation.
- **Switch banner in the preview:** reuse the card's banner copy with dates and a `Postpone` action that closes the dialog without posting (`action-dialog.tsx:264` Escape/discard guard).
- **Response card:** add an evening `Expected vs actual` row with a plain delta in L or kg, naming the suspected component only when evidence supports it (`herd-plan.ts:1528` missing list); give the chart a text equivalent.
- **Feed-lot inventory:** a small list with quantity, age, cost and `Feed`, with consumed lots removed and a refusal that names the herd and day (`action-fields.ts:501-515` for quantity/lot semantics).
- **Receipt:** group, ration name, head count, lot consumed, cost per head and total, days on ration via `ReceiptStage` (`action-dialog.tsx:1043`), with `Feed another group` beside `Done`.
- **Modes:** Guided Farm gets the card, builder and response card; Manual gets `More tools` -> `Livestock` -> `Buy feed` / `Mix ration` / `Feed herd` with schema-driven forms (`schema-form.tsx`); the AI cockpit gets a nutrition trace with components, completeness, expected and actual (`decision-trace-panel.tsx`).

## Data and server needs

- Publish a mix-ration tool with component amounts, or confirm it is out of scope (`src/_elysia/app/src/sessions/tools.ts` action availability).
- Publish a feed-lot identity with quantity, age and cost suitable for a name-based picker (today `action-fields.ts:846-856` has no lot input).
- Publish expected gain/milk and cost per head per day in the ration view (`herd-plan.ts:1494`, `:1499`, `:1518`, `:1521`).
- Publish the settled nightly response and a suspected-component attribution only when the engine supports it.
- Publish switch-penalty dates in the action preview so the warning can precede confirmation (`herd-plan.ts:1510-1550`).
- Use ration names, not `rationId` (`animals-desk.tsx:622-624`).
- Player-managed feed/seed state is not redacted; only RNG-seed keys are (`src/_elysia/app/src/sessions/observation.ts:255-278`).

## Accessibility

- Completeness is a percentage plus missing-component names (`animals-desk.tsx:633-646`), never colour alone.
- Costs show per head per day and per group per day with `$` units (`lib/format.ts`).
- The response chart has a text equivalent and a delta in the herd's unit (L or kg).
- Component rows are a keyboard-navigable table with `<th scope>` headers (`components/ui/table.tsx`).
- Reduced motion keeps the ring update instant (`hooks/use-reduced-motion.ts`).
- At 360 px card, component table (stacked rows) and response card reflow in one column; amount steppers keep 44 px targets.
- Axe clean with the builder open; the ring is announced `80 percent, missing mineral` (`animals-desk.tsx:633-637`).

## Player mental model and learnability

- **Prerequisites:** the student knows a herd group eats feed and that milk or gain responds to the diet (`glossary.ts:228`).
- **Likely misconception:** any feed fills the herd. The ring and missing-component names must show a ration is a recipe with required parts (`animals-desk.tsx:609-646`).
- **First success:** add the missing component, watch the ring fill and the expected milk line rise before feeding.
- **Teaching order:** read a ration card, fix an incomplete ration, preview cost and response, feed, read the response card.
- **Safe practice:** mix and preview rations in the feed barn without feeding until complete — only possible once a builder tool exists.

## Usability risks

- **Feeding an incomplete ration** - prevention: missing components named in the card and preview (`animals-desk.tsx:638-646`); recovery: error offers the component picker and keeps the ration.
- **Switching without noticing the dip** - prevention: banner shows seven days and dates before confirmation (`animals-desk.tsx:647-658`); recovery: `Postpone` until the window passes.
- **Comparing expected with actual too casually** - prevention: response card puts them together with a gap sentence; recovery: gap names the suspected component when evidence allows.
- **Missing component read as zero-cost** - prevention: show `none in storage` with a buy price beside the row, not a silent zero (`shop-dialog.tsx:94-96`); recovery: the row offers the shop or a substitute.
- **Consumed lot fed again** - prevention: consumed lots leave the picker; recovery: refusal names the herd and day.

## Emotional experience and pacing

- **Before:** the herd is lowing and the milk line dipped.
- **During:** hands-on mixing - a recipe coming together with a visible ring.
- **After:** the evening tank either vindicates the mix or teaches what the gap means.
- **Peak and ending:** the response card is the ending; the wagon work order is the working peak.
- **Feeling to remove:** the mystery of a ration that is "complete" without saying why.

## Juice and feedback moments

- **Completeness ring fills** (level 1): the missing item clears and the expected line updates; reduced motion: instant ring; sound: none.
- **Feeding runs** (level 2): the lot is consumed and the herd card shows ration and day count; reduced motion: instant values; sound: none.
- **Switch banner** (level 1): dates and postpone option are visible; reduced motion: same; sound: none.
- **Response card** (level 2): expected and actual draw together with a plain delta; reduced motion: final chart and sentence; sound: none.

## Open questions

- Should the response card blame a component, or only describe the gap until evidence is stronger (`herd-plan.ts:1528`)?
- Is the switch penalty best shown in days, litres or dollars (`herd-plan.ts:1483`)?
- How much of a ration should a student be able to save and repeat before it feels like a spreadsheet?

## Acceptance criteria

- [ ] A student can explain what makes a ration complete and fix one that is not (`animals-desk.tsx:609-646`).
- [ ] Missing components are named before feeding, not discovered after.
- [ ] Expected and actual performance are shown together with a plain gap explanation.
- [ ] A ration switch shows the transition penalty and dates before confirmation.
- [ ] Feed lots are consumed once and cost posts once.
- [ ] Rejections leave the ration and lot intact.
- [ ] No raw tool name, JSON, lot id or ration id appears; rations and lots are named with quantity and cost.
- [ ] Component amounts are bounded, unit-labelled and defaulted; expected performance is labelled an estimate.
- [ ] The preview shows completeness, cost per head, expected response and switch-penalty dates together, and feeding ends in a receipt (`action-dialog.tsx:1043`).
- [ ] A component with no stock shows `none in storage` plus its price, never a zero amount.
- [ ] At 360 px the builder has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- Species ration requirements, component list, completeness evaluation, gain/milk response and the switch penalty are engine-owned (`herd-plan.ts:1477-1557`).
- Feed storage capacity and lot identity are engine state; a feed-lot picker can only list what is published.
- Whether an incomplete ration is refused or merely priced lower is an engine rule; the UI must show which happens and why.
- Whether a mix-ration tool exists at all is a tool/catalog decision; the UI cannot promise `Mix TMR` without one (`action-catalog.ts:392-400`).
