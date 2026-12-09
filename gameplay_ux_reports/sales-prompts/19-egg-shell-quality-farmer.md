# Egg shell quality - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/19-egg-shell-quality-farmer.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - a poultry herd can be collected and its eggs sold through the existing collect chore and generic sale forms, but there is no egg room, grade counts, crack meter, housing guide, buyer offer comparison or premium line anywhere in the dashboard.

## What the prompt asks for

- Egg quality visible: shell grade, cracks, dirt, size and the price each commands.
- The revenue effect of shell quality in dollars per dozen, not a vague multiplier.
- Housing and ranging as quality levers: crowding, nesting, feed, heat and range access.
- Guide compliance as a checklist with a payoff, so the premium is understood.
- Buyer comparison: carton buyer, breaker, direct/CSA, each with standards and prices.
- A fast egg-room loop: collect, grade, pack, sell, cull.
- An Egg room card, morning collection task, Housing guide card, buyer offers, a tray view and a hen house card.
- Attribution when shell quality drops ("Cracks up 4% after heat stress; consider ventilation").

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Egg room tray with grade counts | no | no | no | `HoldingsCard` animal rows show species and head only; no egg product breakdown (`components/play/holdings-card.tsx#animalRows`). |
| Price per dozen by buyer and grade | no | no | no | `ShopDialog`/sale forms show no prices; no buyer offers view. |
| Housing guide checklist and premium | no | no | no | No housing-guide component; `SelectedEntity` shows a building's capacity only. |
| Collect eggs | partial | partial | partial | Guided `collect` chore (`game/action-catalog.ts#DEFINITIONS`) and `manage_livestock` collect form. |
| Sell eggs with grade/premium preview | partial | partial | partial | Generic `sell` chore / `sell_product` form; `PreviewResults` is envelope-level. |
| Set aside breaker eggs | no | no | no | No breaker channel action in the guided catalog; channel tools are generic. |
| Cull hens | partial | partial | partial | Livestock sale/cull forms exist; no egg-specific economics. |
| Egg history | no | no | no | No records view. |

## Gaps

- Egg inventory is one aggregate row per product; grade, defects, size and value per dozen are not projected, so a tray view has no data.
- The hen house card shows capacity only; flock age, health, housing tier, range status and expected shell quality are absent.
- Housing guide items and the premium they unlock are engine/catalog concepts with no UI.
- Buyer offers (carton, breaker, direct) are not compared, and the premium lines are not separated on any statement.
- A shell-quality drop has no attributed cause or next action.
- Collection is a single generic action; the morning loop (collect → grade → pack → sell) is not staged.
- A range or housing premium could be implied by a score but cannot be shown as applied or not applied.

## Proposed UX

- **Egg room card** in Holdings: tray view with grade counts, a crack meter, dirty eggs and the current value at each buyer, plus a list view for screen readers.
- **Morning collection task** in the "Today at the farm" suggestions: `Collect eggs` → `Grade` → `Pack` → `Sell`, each a guided step.
- **Price per dozen card**: carton, breaker and direct prices, with premium lines (range, housing guide, grade) shown separately and marked applied or not.
- **Housing guide card** on the hen house: a checklist (space per hen, nest boxes, range access, feed, enrichment) with met/unmet words and the premium each unlocks.
- **Range premium card**: access hours, weather and the premium applied to eggs sold, not just a score.
- **Buyer offers**: carton, breaker, CSA/direct, each with standards, volume cap, pickup and price, sorted by net per dozen.
- **Hen house card**: flock size, age, health, housing tier, range status and expected shell quality, with `Manage housing`, `Cull` and `Set aside breaker eggs`.
- **Attribution**: "Cracks up 4% after heat stress; consider ventilation" with a `Ventilate` action.
- Empty state: "No eggs yet. Hens start laying after they settle in."

Primary flow: morning task → collect → grade counts → compare buyers per dozen → pack and sell → statement with premium lines → housing guide suggests an upgrade with payback.

## Data and server needs

- Project egg inventory by grade and defect into `TurnContext`: product, grade, dozens, cracked, dirty, size, unit value, buyer prices.
- Add a hen-house view: flock size, age, health, housing tier, range status, expected shell quality.
- Project the housing guide checklist with met/unmet status and the premium each unlocks, and a flag for whether the premium is actually applied.
- Add buyer offer rows with standards, caps, pickup and price per dozen.
- Extend `PreviewResult` for egg sales with grade counts, premium lines and net per buyer.
- Add a breaker channel action if a breaker buyer exists in the catalog.
- Keep shell-quality, housing and range models server-side.

## Accessibility

- Grades and defects are text labels with counts; colour is secondary.
- Prices always show per dozen and the total.
- The tray has a list view for screen readers and narrow screens.
- Housing checklist items are plain sentences with met/unmet words.
- Reduced motion disables collection animations.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The egg room shows grade counts, defects and value before selling.
- [ ] Every premium or discount is a named line on the statement.
- [ ] Guide compliance shows what is met, what is missing and what it pays.
- [ ] A range or housing premium is only claimed if it is actually applied.
- [ ] A quality drop names a likely cause and a next action.
- [ ] The same seed produces the same production, grades and prices.

## Core dependencies (out of scope)

- Whether the shell-quality multiplier and grade multiplier feed the paid price.
- Whether the housing guide and range premiums reach settlement or only a score.
- Poultry production, health and housing models that set shell quality.
- Buyer standards and price data for egg channels.
