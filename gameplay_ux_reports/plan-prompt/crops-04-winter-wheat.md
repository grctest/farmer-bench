# Winter wheat - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/crops-04-winter-wheat.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

Partially supported - the WinterWheatCard remains the only wheat-specific player surface: it renders in the Crops desk for standing wheat with a labelled vernalization gauge, hours of requirement and shortfall, photoperiod, a harvest window tagged "(crop catalog)" and an honest "not published here" horizon pointer (`winter-wheat-card.tsx:209-335`). Nothing moved materially since the previous report: there is still no year-boundary recap of living stands, no carried cost or expected harvest value, no Feekes strip or heading-spray decision, no straw lot card or straw toggle, no DON readout for wheat, and no two-year cash-flow deal block or receipt. The commitment card is also now clearly in breach of the prompt's own "no raw tool name on any wheat surface" rule: it prints `get_field_status` twice, and the engine's horizon notice points at a CLI flag, `season --days 730`, which no player control can reach.

## What the prompt asks for

- Teach the two special things: winter wheat must overwinter to vernalize, and its harvest belongs to the next year.
- Make the long commitment visible and safe: what is in the ground, what it has cost so far, when it pays back.
- Turn the Day-365 boundary into a non-scary transition with a carry-over recap instead of a silent reset.
- Show the Fusarium spray window at heading as a real, timed decision.
- Give the straw byproduct its own visible lot instead of letting it vanish.
- Guided Farm: autumn plan board, Field card through dormancy, year-boundary recap, summer harvest banner.
- Manual: crop guide, vernalization panel, Feekes strip, Field drawer and the plant/top-dress/spray/harvest/store/sell forms.
- AI cockpit: a Winter Wheat job card spanning two years with vernalization, the Fusarium window and cross-year reasoning.
- A planting deal block and receipt that show the two-year cash-flow split with both years named.
- A bounded, defaulted N split, and a bounded harvest moisture target with its dockage or drying cost beside the slider.
- Accessibility: a text/table alternative for the two-year timeline, a labelled vernalization meter, and an escapable recap dialog that returns focus.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Wheat guide with two-year and vernalization notes | partial | partial | no | The glossary defines vernalization (`glossary.ts:51-57`), but the guide grid prints maturity as `${Math.round(daysToMaturity)}d` (`crop-desk.tsx:1718-1721`, `observation.ts:5891`), so a 1,650 °C-day target reads "1650d"; there is no two-year note anywhere in the guide |
| Winter wheat commitment card | yes | no | no | `WinterWheatCard` renders in the Crops desk beside `FieldStandCard` (`crop-desk.tsx:2052-2054`, `winter-wheat-card.tsx:209-335`); it renders nothing when no wheat stands (`:211`) |
| Vernalization meter | partial | partial | no | A gauge with hours and shortfall (`winter-wheat-card.tsx:243-271`); the tone is warning only when `shortfallHours` is published (`:247-251`); the readout is computed for every stand against the wheat requirement (`observe-views.ts:743-759`) and gated by crop only in `get_field_status` (`observability.ts:1036-1074`); no failure consequence or salvage path is shown |
| Requirement basis and next step | yes | partial | no | Basis and `enablingTool` line (`winter-wheat-card.tsx:317-328`); `get_field_status` adds the diagnosis "GDD stays gated until a cold night accrues the remaining hours" (`observability.ts:1066-1072`) |
| Photoperiod and day length | yes | no | no | Factor and day hours (`winter-wheat-card.tsx:272-283`), from `dayLengthHours` and `photoperiodFactor` (`observe-views.ts:3343`, `:3356-3364`) |
| Harvest window and year offset | partial | partial | no | The card shows the catalog window and "year offset 1" with a "(crop catalog)" suffix (`winter-wheat-card.tsx:149-157`, `:284-299`); the catalog harvest is served (`observation.ts:5896`); the field observation publishes neither, while `get_field_status` publishes a run-days window, `yearOffset` and `requiresMultiYear` (`observability.ts:1043-1091`) |
| Horizon notice | partial | partial | no | The card says "not published here · get_field_status warns..." (`winter-wheat-card.tsx:300-314`); `HARVEST_OUTSIDE_HORIZON` with `requiredAbsoluteDay` is published only by `get_field_status` (`observability.ts:1082-1090`) |
| Year-boundary recap of growing crops with carried cost | no | no | no | Finance's "Year boundary" panel covers money (`finance-desk.tsx:1467-1567`), the Integrity carry-over card covers orders (`integrity-desk.tsx:698-735`, `:1735`), and the season recap has one estimated "Growing crops" money row (`season-recap.ts:214`); no stand recap, no carried-cost line, no "still growing next year" tag |
| Field card through dormancy | partial | partial | no | The card subhead says harvest belongs to the next crop year (`winter-wheat-card.tsx:217-219`); `FieldStandCard` shows stand, crust, population, water and pest but no dormancy, winterkill or frost-heave state (`field-stand-card.tsx:426-541`) |
| Two-year cash-flow split at planting | no | no | no | The guided plan shows window, optimum and the soil-temp gauge only (`season-plan.ts:114-150`); the deal summary has no plant case (`action-summary.ts:466-484`); the plant result carries `harvestYearOffset` and `requiresMultiYear` (`registry-work-order-planting.ts:1727-1733`, `:1759-1763`) but the receipt rows are generic details (`outcome-banner.tsx:218-244`, `:597`) |
| Feekes strip and heading spray window | partial | partial | no | Six generic bands (`growth-stage.ts:23-59`) drawn by `StageBar` (`farm-board.tsx:102-124`); Feekes 10.5.1 appears only in tool prose (`observability.ts:1946`) and in harvest timing (`crop-completion-harvest.ts:1121-1132`); no strip, marker or suppression estimate before booking |
| Spring top-dress and N split plan | no | partial | no | The fertilize action is one product and one rate (`action-catalog.ts:225-233`); split application exists only as glossary text (`glossary.ts:744-751`) |
| Harvest moisture, severe gate, sprout and DON | partial | partial | no | `harvestReadiness` reads the market/storage/severe bands and explains them (`crop-plan.ts:780-936`); `get_field_status` publishes winter-wheat sprout risk (`observability.ts:1094-1111`); DON risk is assigned only in the barley branch (`crop-completion-harvest.ts:1121-1164`) |
| Straw as a separate lot | partial | partial | no | Harvest creates a `straw-bedding` lot (`crop-completion-harvest.ts:578`); storage lists it as a generic product row (`storage-desk.tsx:168-235`); no harvest toggle, lot card or separate ledger line |
| Accessible meter and narrow-width layout | partial | no | no | `MetricGauge` is a native `progress` with `aria-label` and `aria-valuetext` (`game-ui.tsx:138-198`) and each field row has an `aria-label` (`winter-wheat-card.tsx:223-226`); rows wrap, but body text is 11 px and the stage tag 10 px (`:226`, `:232`) |

Legend: yes = the surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists; every evidence cell names the component, module or tool.

## Gaps

- The year boundary is handled for money and work orders but not for living stands: nothing player-facing lists a growing wheat field with its carried cost and expected harvest at rollover (`finance-desk.tsx:1467-1567`, `integrity-desk.tsx:698-735`, `season-recap.ts:214`).
- The commitment card carries no money at all: no accumulated cost, no cash-out-to-date, no expected harvest value, so the "what has it cost so far" goal is unmet (`winter-wheat-card.tsx:209-335`).
- The harvest year is catalog truth on this surface: the field observation publishes no harvest window or year offset, so the card always appends "(crop catalog)" and can never say what this field's stand is actually scheduled for (`winter-wheat-card.tsx:149-157`, `:284-299`; `observability.ts:1043-1091` has the field-level answer).
- The horizon notice is an honest pointer, not information: the player must leave the card and call `get_field_status` to learn whether the next-year harvest falls outside the season horizon (`winter-wheat-card.tsx:300-314`, `observability.ts:1082-1090`).
- The vernalization meter states a percentage and a shortfall but not what happens if it is not met; there is no "will it flower?" state, no warm-winter warning and no salvage option (`winter-wheat-card.tsx:243-271`).
- The gauge tone can read success below requirement: when `shortfallHours` is absent the tone falls to success even with an unmet requirement (`winter-wheat-card.tsx:247-251`).
- The vernalization readout is computed against winter-wheat constants for every stand, wheat or not (`observe-views.ts:743-759`, attached at `:3913-3916`); the card filters to wheat, but the served basis is crop-blind.
- No Feekes strip or heading marker: the six generic bands do not name dormancy, boot, heading or anthesis, and 10.5.1 is invisible until after harvest (`growth-stage.ts:23-59`, `observability.ts:1946`).
- Straw has no identity: it is a storage row among many (`storage-desk.tsx:168-235`), with no bale/leave choice and no separate ledger line.
- DON is unnamed for wheat even though the Fusarium timing drives its grade; `donRiskPct` is only assigned for barley (`crop-completion-harvest.ts:1121-1164`).
- Dormancy is invisible: no dormant copy, winterkill or frost-heave chip on the Field card (`field-stand-card.tsx:426-541`).
- Maturity is mislabeled as days, making the two-year crop look like a five-year one (`observation.ts:5891`, `crop-desk.tsx:1718-1721`).
- No N split plan and no two-year deal block or receipt split (`action-catalog.ts:225-233`, `action-summary.ts:466-484`, `outcome-banner.tsx:218-244`).
- (new) Raw tool names appear on the wheat card: `get_field_status` is printed in the horizon fallback and again as the "next step" (`winter-wheat-card.tsx:304`, `:326`), directly against the prompt's "no raw tool name or id appears on any wheat surface".
- (new) The published horizon remedy is a CLI flag, not a player action: `enablingTool: 'season --days 730'` (`observability.ts:1087`) names a developer command the dashboard exposes nowhere.

## Proposed UX

- **Commitment card (extend the existing one).** Keep the gauge and rows, add a state label ("needs more cold", "satisfied", "at risk after a warm winter"), one line of consequence, the carried cost to date, the harvest-window countdown and a "Still growing next year" tag. Replace the raw tool names with a "Field status" affordance and keep the "not published" wording for missing values (`winter-wheat-card.tsx:243-328`).
- **Year-boundary recap dialog.** On rollover, list each winter wheat field with stand, stage, carried cost, expected harvest window and what happens next; Escape or "Keep farming" dismisses it, focus returns, and the journal keeps a copy. Reuse the finance carry-over groups as the money spine (`finance-desk.tsx:1467-1567`).
- **Field card, dormant mode.** Dormant copy, winterkill/frost-heave risk chips and the vernalization state beside the existing stand rows (`field-stand-card.tsx:426-541`).
- **Feekes strip.** Named stages from emergence to grain fill, 10.5.1 highlighted with the suppression estimate and a "book the fungicide" action.
- **Harvest panel.** Moisture against the wheat market band, the severe gate, sprout damage, DON as a grade and dollar effect, and a straw bale/leave toggle (`crop-plan.ts:780-936`).
- **Straw lot card.** Quantity, channel and price, separate from the grain lot, with two ledger lines.
- **Plant deal block and receipt.** "Planted this autumn, harvested next July. Costs now, revenue next year." with each year named; repeat it on the receipt (`action-summary.ts:466-484`, `outcome-banner.tsx:218-244`).
- **AI cockpit card.** Read-only: two-year span, vernalization progress, Fusarium window, and each decision with a one-sentence reason.

## Data and server needs

- Publish `harvestWindow`, `yearOffset`, `requiresMultiYear` and `harvestHorizonNotice` in the field observation, reusing the shape `get_field_status` already builds (`observability.ts:1043-1091`); align key names with the card, which reads `harvestWindow.window` and `yearOffset` (`winter-wheat-card.tsx:149-157`).
- Publish carried cost and expected harvest value per growing stand for the recap.
- Gate the vernalization readout on the crop in the observation, not only in the tool (`observe-views.ts:743-759`, `observability.ts:1036-1038`).
- Publish DON risk for winter wheat, not only barley (`crop-completion-harvest.ts:1121-1164`).
- Publish a Feekes stage mapping and the Fusarium protection window per field from the harvest timing (`crop-completion-harvest.ts:1121-1132`).
- Surface the straw lot's product identity and channel in storage and market projections (`crop-completion-harvest.ts:578`).
- Add a split-N plan argument or a derived display of each top-dress amount, date window and cost.
- Replace the CLI `enablingTool` on the horizon notice with a dashboard route or drop it (`observability.ts:1087`).

## Accessibility

- The meter is already a native `progress` with a text value and `aria-valuetext` (`game-ui.tsx:190-198`); extend the value text to name the requirement ("62.5% of the chilling requirement") rather than "of 100".
- Raise the 11 px body and 10 px stage tag to the 12 px in-play minimum (`winter-wheat-card.tsx:226`, `:232`).
- The recap dialog must move focus in, close on Escape, return focus and stay reachable from the journal; the season recap dialog is the existing pattern (`season-recap.tsx:116-128`).
- Color is never the only carrier: the gauge pairs tone with the hours text, and the warm-winter state must be a word, not just amber.
- The Feekes strip announces "Feekes 10.5.1, heading" and stacks as a list at 360 px with 44 px targets.
- Dormant-state art respects reduced motion and stays readable in high contrast.

## Player mental model and learnability

- **Prerequisites:** the student has finished one summer crop year, knows a season boundary exists, and can read a growth-stage bar.
- **Likely misconception:** the crop is lost at Day 365. The commitment card says harvest belongs to the next crop year (`winter-wheat-card.tsx:217-219`), but only a recap with carried cost can prove the field is an asset.
- **First success:** plant in the autumn window, watch the gauge fill through winter, and carry the field through the boundary intact.
- **Teaching order:** the two-year commitment, autumn planting, dormancy and vernalization, spring top-dress, the 10.5.1 spray, harvest, straw, DON.
- **Safe practice:** the card stays inspectable all winter and the recap rehearses the boundary before it happens.

## Usability risks

- **Reading "year offset 1" as this year's harvest** - prevention: name the target year ("harvest July next year") beside the offset; recovery: the field-published horizon in the recap corrects it.
- **Treating the commitment card as the boundary recap** - prevention: the recap is a distinct dialog at rollover; recovery: the journal keeps it.
- **Trusting a green gauge at half requirement** - prevention: tone follows the state, not only a published shortfall (`winter-wheat-card.tsx:247-251`); recovery: the state label names what is missing.
- **Missing the heading spray window** - prevention: the Feekes strip highlights 10.5.1 and a spring reminder can be set; recovery: a Fusarium/DON explanation shows what the miss cost.
- **Confusing straw and grain income** - prevention: the straw toggle sits in the harvest panel and the lots stay separate; recovery: two ledger lines.
- **Reading the two-year cash flow as this year's loss** - prevention: "costs now, revenue next year" with each year named on the deal block; recovery: the carried-cost line explains where the money sits.
- **Hunting a tool name to act on the horizon warning** - prevention: the card offers a real control; recovery: the journal repeats the warning in plain words (`winter-wheat-card.tsx:300-314`).

## Emotional experience and pacing

- **Before:** the long-game curiosity of sowing into next year.
- **During:** patience - a quiet dormant field with a gauge that slowly fills, then a compressed spring of decisions.
- **After:** payoff or an honest lesson, with the boundary feeling like a milestone rather than a reset.
- **Peak and ending:** the summer harvest after a full year on the books is the peak; the next boundary's recap is the ending. Remove anxiety about the Day-365 transition.

## Juice and feedback moments

- **Vernalization meter** (level 1): cold hours tick up through winter with a state label; reduced motion: the same numbers; sound: none. The gauge exists (`winter-wheat-card.tsx:243-252`); the tick and state label do not.
- **Year-boundary recap** (level 3, milestone): the card sweeps through carried cost and expected harvest, then dismisses to the field still on the map; reduced motion: static recap with the field highlighted; sound: opt-in page turn. Not built.
- **Heading spray window** (level 2): the Feekes strip pulses at 10.5.1 with the suppression estimate; reduced motion: a static marker; sound: none. Not built.

## Open questions

- Does the harvest window read better as a calendar date with the year named than as "year offset 1", and does the catalog suffix help or undermine trust?
- Is a warm-winter failure best framed as salvage, or should the player be allowed to gamble on a cold snap by default?
- How much DON detail is useful before a wet year actually happens?

## Acceptance criteria

Status: none met in full; the vernalization meter, the harvest window and the "not published" honesty are partial.

- [ ] A student understands before planting that winter wheat harvests in the next year.
- [ ] The year-boundary recap shows the growing field, its cost so far and its expected harvest.
- [ ] The Field card survives the boundary with its stand, stage and history intact.
- [ ] Vernalization appears as a progress meter with a plain-language explanation of failure.
- [ ] The Feekes 10.5.1 spray window is discoverable and its effect on Fusarium/DON is explained.
- [ ] Straw and grain appear as separate lots and separate ledger lines.
- [ ] A wet harvest shows sprout damage and DON as grade and dollar effects.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] The planting dialog shows the two-year cash-flow split with both years named and ends in a receipt that repeats it; no raw tool name or id appears on any wheat surface (`winter-wheat-card.tsx:304`, `:326` still fail this).
- [ ] The N split is bounded and defaulted, and each top-dress amount is unit-labelled (lb/ac) with its date window.
- [ ] The boundary recap is escapable, returns focus, and a missing vernalization or DON value reads "not published", never zero.
- [ ] The vernalization meter and Feekes strip pair colour with stage text and a number, are axe-clean, and stack without overflow at 360 px.
- [ ] A test names the behaviour: a field planted in autumn survives the boundary with its carried cost and harvest window shown in the recap.

## Core dependencies (out of scope)

- The vernalization gating and cross-year stand persistence in the engine.
- The `year_offset` harvest scheduling and Day-365 save semantics.
- The Fusarium/DON disease model and straw byproduct registration.
- The grain-handling profile and market pricing.
