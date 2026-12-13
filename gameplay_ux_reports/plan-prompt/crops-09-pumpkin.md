# Pumpkins - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-09-pumpkin.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Needs core work - the generic plant/scout/harvest/sell chores exist, but the contract gate, hand-harvest crew costing, pollination card and cool-holding clock that make pumpkins a specialty crop have no representation in the dashboard, and the produce lot is classified as a general lot.

## What the prompt asks for

- Teach that pumpkins are a contract-gated, hand-harvested, pollination-critical specialty crop, not a grain.
- Make the strongest pollination effect in the game legible: bloom, pollinators, fruit set.
- Show hand harvest as real labour: crew size, hours and cost before commitment.
- Make the holding window urgent: 7-14 days at 10-13 °C, chilling injury below 10 °C, no grain-bin logic.
- Cover the contract gate and the direct-market fallback, including a rejection path.
- Provide a pumpkin guide, contract-gate card, pollination card, hand-harvest dialog, cool-holding panel, lot card, Market desk and empty state.
- Show frost risk through flowering and harvest, with a countdown rather than a generic weather chip.
- Grade honestly: bruising and immaturity earn less, with the reason on the ticket.
- Keep Guided Farm warm and teaching, Manual precise and quiet, and the AI cockpit sober and observable.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the pumpkin guide | partial | partial | no | The Crop guide card shows name, category, maturity, seed rate and stand life only (`crop-desk.tsx:864-913`, `crop-plan.ts:257-285`); the specialty flags `pollination_dependent` (`crops/pumpkin.json:72`) never render. |
| Contract gate before planting | no | no | no | The Plant card is always offered from the catalog (`crop-desk.tsx:186-251`), and nothing reads a buyer first; pumpkin reaches only direct local, CSA and the certified food hub (`markets.json:64-81,151-178`) while the spot elevator does not buy it (`markets.json:20-32`). |
| Plant in the May 10 - Jun 10 window | partial | partial | no | `plant` is a generic form (`action-catalog.ts:44-52`); the Guided season preview lists field, acres, stage, soil temp and water, never the crop window (`crop-season-wizard.tsx:34-82`, `season-plan.ts:30-109`). |
| Arrange pollination | partial | no | no | Pollination is observed in the engine (`observe.ts:1132-1139`) but not in the wire contract; the apiary desk is read-only in the neighbours desk (`neighbours-desk.tsx:285-290,630-665`); a bloom/hive caution exists only in pest triage (`pest-triage-wizard.tsx:185-202`). |
| Hand harvest with crew and hours | partial | partial | no | Harvest is one generic action with machine and operator inputs (`action-catalog.ts:135-143`); the crew plan shows a roster and task queue (`crew-plan.ts:178-320`) but no hand-pick hours, cost per acre or expected pounds. |
| Cool holding and chilling protection | partial | partial | no | Holding temp, RH, days and window are projected (`protocol.ts:848-853`) and printed in the passport (`lot-quality.ts:411-433`), but pumpkin classifies as `other` so the produce profile never appears (`lot-quality.ts:853-859,867-885`), and the generic thresholds flag 15% moisture and 25-30 °C instead of the 10 °C floor (`lot-quality.ts:389-393,411-416`; `storage-desk.tsx:23-24,193-194`). |
| Frost countdown | partial | partial | no | Field weather outlook shows low/high/rain bands (`field-stand-card.tsx:116-148`) and a generic frost suggestion can fire (`suggestions.ts:171-190`), but no pumpkin bloom or harvest countdown exists. |
| Sell or deliver on contract | partial | partial | no | Direct/CSA channels are in the catalog (`markets.json:64-81`) and saleable lots show quote and grade (`market-depth.tsx:52-250`), but the sale surface is a generic "Sell grain" wizard (`grain-sale-wizard.tsx:13,57`) and contract obligations are not shown (`protocol.ts:779-788`). |
| Grade, bruising and holding age on the ticket | partial | partial | no | The lot quality detail prints grade discount and dockage (`lot-quality.ts:55-62,142-148`) from `SALEABLE_LOT_KEYS` (`observation.ts:186-216`); there is no bruising field, no holding age on the sale lot and no `pumpkin` grade reason. |
| Empty state and season review | no | no | no | The catalog empty text is generic (`crop-desk.tsx:845-848`); the recap is money, score and decision counts (`season-recap.ts:295-304`). |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- No contract gate: a student can plant pumpkins with no buyer even though the spot elevator will not take them (`markets.json:20-32`), and nothing points to the direct outlets first.
- No holding profile: produce at 10-13 °C, 70-75% RH for 7-14 days (`grain-handling.json:248-267`) is invisible because the lot class resolves to `other` (`lot-quality.ts:853-859`); the panel's 15.5% moisture and 30 °C flags are grain logic applied to fruit (`storage-desk.tsx:23-24,193-194`).
- No chilling warning below 10 °C even though the lot carries `holdingTempC` (`protocol.ts:848`), so a cold cellar silently damages the crop.
- No hand-harvest labour preview: no crew size, hours, cost per acre or expected pounds before the order; the harvest form asks only for a machine and operator (`action-catalog.ts:135-143`).
- Pollination is invisible at bloom; a spray during bloom warns only if the player enters through the pest triage wizard (`pest-triage-wizard.tsx:185-202`).
- Frost is a generic weather line, not a countdown tied to the pumpkin harvest window (`crops/pumpkin.json` harvest block) or to bloom.
- No bruising or immaturity reason on the ticket, and no direct-market fallback after a contract rejection.
- The 15% harvest-moisture rule (`crop-plan.ts:338-344`) will always call a pumpkin "too wet", teaching the wrong thing about a produce crop harvested at 80-90% moisture (`grain-handling.json:251-255`).

## Proposed UX

- **Pumpkin guide:** a specialty hero card with three badges (contract-gated, hand-harvested, pollination-dependent) and a holding-profile card (10-13 °C, 70-75% RH, 7-14 days, chilling below 10 °C), opened from the Crop guide card.
- **Contract gate:** the Plant action for pumpkin opens a gate card that names the required buyer, links to the Market desk's direct/CSA outlets, and shows the signed contract's volume and delivery window before the planting form appears.
- **Pollination card at bloom:** hive coverage from the apiary desk, bloom status, fruit-set estimate, and a warning if a spray is planned during bloom, with the expected loss.
- **Hand-harvest dialog:** crew size with steppers, hours, cost per acre, expected pounds and the weather window; after the pass, actual hours and pounds sit beside the estimate.
- **Cool-holding panel:** a shelf-life bar, temperature setting with the 10 °C floor drawn as a hard line, humidity, days remaining, and a "deliver now" recommendation when grade starts to fall.
- **Lot card:** pounds, grade, bruising, holding age and the contract or spot channel, with a plain reason for any discount.
- **Market desk:** contract delivery, direct/CSA and food hub side by side, with a rejection showing the reason and the direct fallback together.
- **Empty state:** "No pumpkins yet - a specialty crop needs a buyer and a crew" with the two prerequisite links.
- Primary flow: plan board → buyer gate → plant → bloom pollination card → frost watch → hand-harvest preview → cool holding → deliver or sell direct → ticket.

## Data and server needs

- Add a produce class to `storageGuidance` or project the handling profile directly (`lot-quality.ts:867-885`), so the 10-13 °C, 70-75% RH and 7-14 day window comes from `grain-handling.json:248-267` rather than a hard-coded grain threshold.
- Surface `holdingTempC`, `holdingRhPct`, `holdingWindowDays` and `elapsedHoldingDays` (`protocol.ts:848-853`) as a typed holding view with the crop's safe bands and a chilling flag.
- Project the pollination observation (`observe.ts:1132-1139`) into `protocol.ts`, and type the apiary desk (`DeskViews.apiary` is `unknown`, `protocol.ts:936`) with hive count, cost and expected fruit-set delta.
- Extend `ContractTermsView` (`protocol.ts:779-788`) with per-contract volume, price and delivery window, and add pumpkin contract/direct outlet data to the sales projection (`SalesDeskView`, `protocol.ts:797-817`).
- Add hand-labour inputs and costing to the harvest action or a dedicated hand-harvest order; the scheduler's crew capacity exists (`crew-plan.ts:135-178`) but is not exposed for this crop.
- Carry bruising, maturity and holding age onto `SALEABLE_LOT_KEYS` (`observation.ts:186-216`) so the ticket can explain the grade.
- Expose the crop's harvest window and frost risk from the catalog (`crops/pumpkin.json`) alongside the weather outlook already projected (`field-stand-card.tsx:116-148`).

## Accessibility

- The holding countdown is text plus a bar, never color alone, and the 10 °C floor is named in words.
- The crew dialog uses plain number inputs with steppers, units (people, hours, $/ac) and inline validation.
- Temperature is shown in the player's unit with the safety threshold named, and frost warnings pair icon, text and color.
- Hand-harvest and fruit-set animations respect reduced motion, falling back to the pound total and a row highlight.
- The contract gate and holding panel are keyboard reachable, focus-managed dialogs, not disabled buttons with tooltips.

## Player mental model and learnability

- **Prerequisites:** the student has managed a pollination-dependent crop and a contract, and knows a crew costs hours.
- **Likely misconception:** pumpkins store like grain. The holding panel must show 7-14 days at 10-13 °C and chilling injury below 10 °C, with no bin or dryer logic.
- **First success:** sign one buyer, plant, get fruit set with hives, hand-pick with a small crew and deliver inside the holding window.
- **Teaching order:** the contract gate, warm ground and planting, pollination, hand-harvest labour, cool holding and chilling injury, then delivery or direct market.
- **Safe practice:** contract and labour previews show costs before commitment, and holding versus immediate delivery can be compared without a penalty.

## Usability risks

- **Planting with no buyer** - prevention: the gate blocks planting with a route to the Market desk; recovery: the guide offers the direct outlet path.
- **Holding too long or too cold** - prevention: the shelf-life bar and a chilling warning below 10 °C; recovery: the panel recommends delivery and shows the grade loss in dollars.
- **Underestimating hand harvest** - prevention: the dialog previews crew size, hours and cost per acre; recovery: actual hours are shown afterwards with a crew-queue option.
- **Trusting a contract delivery** - prevention: grade, bruising and holding age are shown before the truck leaves; recovery: a rejection shows the reason and the direct-market fallback.

## Emotional experience and pacing

- **Before:** the special-occasion energy of a late-spring specialty crop that needs a buyer first.
- **During:** a busy flowering-and-harvest stretch with frost and shelf-life clocks running together.
- **After:** either a delivered contract or the scramble of a direct-market sale, both legible in the ticket.
- **Peak and ending:** the first loaded hand-harvest is the peak; the contract delivery screen is the ending. Remove the feeling that holding is free.

## Juice and feedback moments

- **Fruit set** (level 3, milestone): small pumpkins appear under the bloom and the fruit-set estimate ticks up to the settled factor; reduced motion: a fruit icon and the number; sound: none.
- **Hand harvest** (level 2): the crew moves down the row and the pound total counts; reduced motion: the total with a row highlight; sound: opt-in soft thump.
- **Holding clock** (level 1): the days-remaining bar shrinks and turns amber; reduced motion: a static text countdown; sound: none.

## Open questions

- How much holding time should a student get to feel the window without being trapped by it?
- Is a contract required for too long, or should a direct outlet be available from the first pumpkin?
- Do players read the bruising grade, or only the final price?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands before planting that pumpkins need a buyer and hand labour.
- [ ] Pollination status and fruit set are visible through flowering.
- [ ] The hand-harvest dialog previews crew cost and expected pounds.
- [ ] Holding past the window or below 10 °C produces a clear, explained loss.
- [ ] A bruised or immature lot earns less with the reason shown.
- [ ] A contract rejection offers a direct-market fallback.

## Core dependencies (out of scope)

- The strongest-pollination yield model.
- The produce holding and chilling-injury model.
- Contract-gated settlement and direct-market pricing.
- Hand-labour capacity and crew costing in the scheduler.
