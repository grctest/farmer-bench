# Egg shell quality - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/19-egg-shell-quality-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine already grades egg lots from shell quality, pays a range-housing premium and refuses contaminated floor eggs, but the dashboard shows only a generic product count: there is no egg room, no grade/defect split, no housing guide and no premium line before or after a sale.

## What the prompt asks for

- An Egg room view with dozens collected, grade counts, cracked and dirty eggs, and the current value at each buyer.
- A price-per-dozen card that separates carton, breaker and direct channels and itemizes the range, housing-guide and grade premiums.
- A housing guide checklist (space, nests, range access, feed, enrichment) with met/unmet items and the premium each unlocks.
- A range-premium card tied to access hours and weather, shown as money on eggs sold, not a score.
- Hen-house management: flock size, age, health, housing tier, range status and expected shell quality, plus cull economics.
- A fast collect → grade → pack → sell → cull loop, with a breaker route for cracked eggs.
- Cause attribution when shell quality drops ("cracks up 4% after heat stress"), and a guide premium shown as applied or not applied.
- Collection/grading as worker chores, plus automation rules ("collect every morning", "alert on crack rate > 5%") with a log.
- Egg history under Records → Livestock → Eggs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Egg room with grade counts and defects | no | no | no | Only a generic `Production:` line for product-bearing herds (`components/game/animals-desk.tsx:136-145`) fed by `productionCard` unit text (`game/herd-plan.ts:331-338`). |
| Cracked / dirty / floor-egg loss visible | no | partial | no | Floor-egg degradation is computed (`engine/poultry.ts:720-765`) and alerted (`engine/poultry.ts:977-984`); no broken/contamination reading is projected to the client. |
| Price per dozen by grade and buyer | no | no | no | One lot grade and one net/unit in the sale table (`components/game/market-depth.tsx:79-149`); catalog base is $3.20/dozen (`catalog/data/products/livestock.json:5-18`). |
| Shell-quality multiplier explained | no | no | no | Engine multiplier from live flock plus settled lot grades (`tools/livestock/registry-livestock-sales.ts:246-300`); returned only in tool data (`:1588-1600`). |
| Housing guide checklist with premium | no | no | no | Range housing premium is applied at settlement (`registry-livestock-sales.ts:310-330`); nothing in the UI describes the guide or the 1.12 premium. |
| Range premium card | no | no | no | Premium folded into `settlementStageMultiplier` (`registry-livestock-sales.ts:1238-1242`); no card, no access hours, no weather link. |
| Hen-house card with expected shell quality | partial | partial | no | Herd page shows health, housing note and product units (`animals-desk.tsx:577-640`); `shellQualityPct` lives on poultry batches (`engine/poultry.ts:90-114`) but poultry cycles are not in the herd protocol projection (`_elysia/app/src/sessions/observation.ts`, `protocol.ts` have no poultry key). |
| Buyer offers: carton, breaker, direct/CSA | no | no | no | Eggs have one catalog product and no buyer lanes; the sale list is the generic lot table. |
| Breaker route for cracked eggs | no | no | no | No breaker buyer exists; the only defect outlet is paid disposal of contaminated eggs (`engine/food-safety.ts:765-800`, $25.00 charge). |
| Collect / grade chore | yes | yes | yes | `Collect products` action (`game/action-catalog.ts:245-252`); egg lot minted at collection with a settled grade (`engine/species-husbandry.ts:390-438`). |
| Cull hens | yes | yes | yes | `Cull or retire birds` (`action-catalog.ts:707-715`) over `cull_livestock` (`tools/registry/animal-care.ts:960`). |
| Automation: daily collect, crack alert | partial | partial | no | `egg_collector` automation collects 0.08 dozen/head/night and mints `AUTO-EGG` lots (`engine/automation-effects.ts:59-70,183-295`); rule drawer in the Equipment desk (`components/game/equipment-desk.tsx:1339-1401`) has no crack-rate rule. |
| Contamination guard | partial | partial | no | Sale refusal at any contamination share (`engine/food-safety.ts:498-560`); the reason reaches the player only as a generic outcome code. |
| Records → Livestock → Eggs history | no | no | no | Generic record browser (`components/game/records-dialog.tsx`); no egg production, grade or price history. |
| Empty state | no | n/a | n/a | No egg surface exists to carry the "No eggs yet" state. |

Legend: yes = a first-class path exists in that mode; partial = a generic form, preview, slice or transcript covers part of it; no = nothing in that mode.

## Gaps

- The egg room does not exist. The only egg-facing card is the herd page's generic production line (`animals-desk.tsx:136-145`), so the player never sees grade counts, cracks, dirt or value at a glance.
- `shellQualityPct` is a first-class engine value (lay multiplier `engine/poultry.ts:646-655`, B grade below 80% `:90-114`) but it is not in the herd observation sent to the dashboard; the player can read it only by running `manage_poultry action=status` (`tools/registry/poultry.ts:244-280`).
- Floor-egg breakage and contamination are priced (`poultry.ts:720-765`) yet have no visible share; a contaminated lot can only be discovered at sale refusal or after paying the $25.00 disposal (`food-safety.ts:765-800`).
- The housing premium and shell multiplier are applied silently at settlement (`registry-livestock-sales.ts:1238-1242`). The sale preview (`game/sale-estimate.ts:14-44`) shows base, haircut and net only, so the premium is never a named line.
- No guide card maps housing, nesting, range, feed or enrichment to the premium. The player cannot tell whether 1.12 was earned or missed.
- The sale table is grain-shaped: columns Lot / Crop / Qty / Grade / Net / Haircut / Moisture (`market-depth.tsx:79-149`), with inspection gauges limited to wet holding, moisture, test weight, mycotoxin and dockage (`game/lot-quality.ts:259-313`) - none of which is an egg defect.
- There is no breaker outlet, no storage limit shown, and no way to set cracked eggs aside; the loss is simply absorbed into the collected total.
- The shell-quality alert (`poultry.ts:977-984`) is the only causal message, and it names no lever; heat, crowding, age and calcium are all possible in the model but none is offered as a next action.
- Automation exists as an engine profile but the crack-rate alert rule is not offered, and the automation log is not surfaced as egg-specific history.

## Proposed UX

- **Egg room card** on the Animals desk for layer herds: a tray summary line ("42 dozen · shells good · 3 cracked · 2 dirty"), a compact grade strip (A / free-range A / B / contaminated) with counts and per-dozen value, and three verbs: `Collect`, `Set aside`, `Sell`.
- **Hen-house card** beside it: flock head and age, laying batches, photoperiod with the 14 h stimulatory marker, shell-quality percent as a labelled meter, housing/range chip, molt state, and one cause sentence with a lever ("shell 78% - below the B-grade line; raise light to 14 h or check calcium").
- **Housing guide checklist**: plain-sentence rows (space per hen, nest boxes, range access, feed, enrichment) each with a met/unmet word and the premium it unlocks; the footer states "Range premium applied: +12% on eggs from this flock" or "not applied - no range access".
- **Sale dialog** for eggs: grade lines with dozens and $/dozen, then premium lines (`shell quality ×0.86`, `range housing ×1.12`, `grade B`), then net; a `Breaker` tab with its lower price and the contamination guard explained.
- **Breaker route**: cracked and dirty dozens move to a second line at a discount instead of vanishing; contaminated lots show the disposal cost before the player commits.
- **Buyer strip** (only if catalog channels exist): carton, breaker and direct cards with standard, volume cap and price, sorted by net.
- **Cull dialog**: head, cull price, meat/compost value and the flock's remaining lay potential, with a confirmation.
- **Automation rule card**: "Collect every morning" and "Warn when crack rate > 5%" toggles with a one-line rule summary and a recent-runs log.
- **Empty state**: "No eggs yet. Hens start laying after they settle in - check the flock's light and feed."

Primary flow: open the hen-house card → read shell meter and guide status → collect → grade strip → choose carton or breaker → preview with premium lines → confirm → statement and journal line → adjust light/housing or cull.

## Data and server needs

- Project layer batch state into the herd observation or a dedicated `eggRoom` desk slice: `shellQualityPct`, `photoperiodHours`, molt date, floor-egg `brokenPct`/`contaminationPct`, and accrued egg units. The engine already computes them (`engine/poultry.ts:720-765,999-1053`; batch view `engine/observe-views.ts:3420-3445`).
- Add a read-only egg quote projection with the same stages as settlement: lot grade, `eggShellQualityMultiplier`, `eggHousingPremium`, contamination floor and net per dozen (`registry-livestock-sales.ts:246-330`).
- Carry the quote into `SaleableLotView` (`_elysia/app/src/protocol.ts:646-673`) or a dedicated preview tool so the sale dialog and the statement cannot diverge.
- Publish the floor-egg loss as an explicit accrued-versus-collectable difference, not a silent deduction (`poultry.ts:796-820`).
- Surface the shell-quality and floor-egg alerts with an enabling action, and add heat/crowding/calcium cause tags where the engine knows them.
- Expose automation rules and their run log; add a crack-rate threshold rule only if the automation model supports thresholds.
- Keep grade thresholds, the housing premium and buyer standards server-side; the UI only labels them.

## Accessibility

- The tray has a list/table view with text grade names and counts; color is never the only grade encoding.
- Prices always show both $/dozen and the line total, with tabular figures and an explicit unit.
- Shell-quality and defect meters carry a numeric value and `aria-valuetext` (the existing progress idiom, `components/ui/progress.tsx`), not fill alone.
- Checklist rows are real list items with "met"/"not met" words, reachable by keyboard in reading order.
- Reduced motion disables the tray-fill animation; counts and premium lines appear at their final values.
- The disposal and cull confirmations are focus-trapped dialogs with a cancel that returns focus to the egg room.

## Player mental model and learnability

- **Prerequisites:** the student owns a layer flock and has collected eggs at least once.
- **Likely misconception:** all eggs sell at one price, and the housing premium is automatic. The egg room must show grade counts, and the guide card must show met/unmet items beside the premium.
- **First success:** collect a batch, read the grade strip, sell to one buyer, and see the shell and housing lines on the statement.
- **Teaching order:** collect → grade strip → sell with premium lines → housing guide → range/light improvement → cull. The breaker and contamination routes appear only after the first cracked or dirty batch.
- **Safe practice:** the sale dialog is read-only until confirm, the housing investment previews cost and weekly payback, and a `Practice, unranked` run lets the student cull a flock without a ranked consequence.

## Usability risks

- **Selling cracked eggs inside a carton lot** - prevention: the grade strip separates cracked/dirty dozens and the carton line excludes them; recovery: the `Set aside` action moves them to the breaker line at its lower price.
- **Believing the guide premium is applied when it is not** - prevention: the premium line appears on the statement only when the multiplier was actually in the settlement; recovery: the guide card names the missing item and its lever.
- **Buying housing with no payback** - prevention: the manage dialog shows cost, expected premium and payback in weeks from the same multiplier the sale uses; recovery: the investment stays cancellable before confirmation.
- **Trust risk - the previewed shell grade differs from the settled one** - prevention: one multiplier feeds preview and settlement, and the preview is tagged `estimate`; recovery: the statement shows the settled multiplier and the delta, attributed to the flock or lot grade.

## Emotional experience and pacing

- **Before:** the morning collection is a small ritual - tray, flock, light.
- **During:** sorting should feel like tidying a real tray; each grade bucket fills and the cracked pile is honest, not punishing.
- **After:** pride in a clean tray and a fair check, with the premium visible as earned.
- **Peak and ending:** the first named premium line on the statement is the peak; the hen-house card at a better housing tier with a higher shell meter is the ending. Remove the feeling of an unexplained haircut.

## Juice and feedback moments

- **Collection** (level 2): counts tick into grade buckets and cracked eggs land in their own tray; reduced motion: final counts only; sound: soft cluck, opt-in.
- **Sale statement** (level 2): grade then premium lines reveal in order to the net; reduced motion: full statement at once; sound: none.
- **Guide item met** (level 1): the checklist row flips to "met" with the premium it unlocks; reduced motion: same; sound: none.

## Open questions

- Do students invest in range and housing before a quality dip, or only after one?
- Is the breaker route understood as a real option rather than a punishment?
- Which buyer mix teaches the premium best: one premium buyer or three standards?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The egg room shows grade counts, defects and value before selling.
- [ ] Every premium or discount is a named line on the statement.
- [ ] Guide compliance shows what is met, what is missing and what it pays.
- [ ] A range or housing premium is only claimed if it was actually applied.
- [ ] A quality drop names a likely cause and a next action.
- [ ] The same seed produces the same production, grades and prices.

## Core dependencies (out of scope)

- Whether the shell-quality and housing multipliers reach the paid price (they do today, `registry-livestock-sales.ts:1238-1242`) and how they are projected.
- Poultry production, health and housing models that set shell quality.
- Buyer standards, breaker demand and price data for egg channels.
- Automation rule semantics for a crack-rate alert.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The egg room does not exist. The only egg-facing card is the herd page's generic production line (`animals-desk.tsx:136-145`), so the player never sees grade counts, cracks, dirt or value at a glance.
  - `shellQualityPct` is a first-class engine value (lay multiplier `engine/poultry.ts:646-655`, B grade below 80% `:90-114`) but it is not in the herd observation sent to the dashboard; the player can read it only by running `manage_poultry action=status` (`tools/registry/poultry.ts:244-280`).
  - Floor-egg breakage and contamination are priced (`poultry.ts:720-765`) yet have no visible share; a contaminated lot can only be discovered at sale refusal or after paying the $25.00 disposal (`food-safety.ts:765-800`).
  - The housing premium and shell multiplier are applied silently at settlement (`registry-livestock-sales.ts:1238-1242`). The sale preview (`game/sale-estimate.ts:14-44`) shows base, haircut and net only, so the premium is never a named line.
  - No guide card maps housing, nesting, range, feed or enrichment to the premium. The player cannot tell whether 1.12 was earned or missed.
  - The sale table is grain-shaped: columns Lot / Crop / Qty / Grade / Net / Haircut / Moisture (`market-depth.tsx:79-149`), with inspection gauges limited to wet holding, moisture, test weight, mycotoxin and dockage (`game/lot-quality.ts:259-313`) - none of which is an egg defect.
  - There is no breaker outlet, no storage limit shown, and no way to set cracked eggs aside; the loss is simply absorbed into the collected total.
  - The shell-quality alert (`poultry.ts:977-984`) is the only causal message, and it names no lever; heat, crowding, age and calcium are all possible in the model but none is offered as a next action.
  - Automation exists as an engine profile but the crack-rate alert rule is not offered, and the automation log is not surfaced as egg-specific history.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
