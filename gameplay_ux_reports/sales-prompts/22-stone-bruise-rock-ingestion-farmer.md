# Stones, bruising and rock ingestion - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/22-stone-bruise-rock-ingestion-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the stone survey is genuinely good: the field card shows load against a crop ceiling with an after-pass estimate, and the engine prices both bruise dockage and rock strikes. But the harvest preview, the bruise line on the lot, the rock-strike event, the rock trap and the clean-field comparison are all invisible.

## What the prompt asks for

- A field stone-risk badge with a plain "what this means" sentence and a map tint before harvest.
- A harvest preview showing expected bruise dockage, rock-strike chance, machine wear and a protect toggle.
- A root-crop lot card with bruise percentage, dockage in cents per unit and a net estimate.
- A machinery card with condition and a downtime banner listing the work orders it blocks.
- A rock strike that is dramatic and fair: a real repair bill, real downtime and clear prevention.
- Mitigation with visible payoff: scout, slower pass, rock trap, skilled operator.
- Warnings for stony ground at high speed, a missing trap on a high-risk field, a booked repair shop.
- A post-harvest learning recap: "a clean field would have paid X more".

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field stone-risk badge and sentence | yes | partial | partial | Stone survey rows with load-vs-ceiling meter, verdict and after-pass risk in `components/game/field-pass-planner.tsx:53-113`, in the Crop desk (`crop-desk.tsx:1073-1084`); data from the field observation (`engine/observe-views.ts:2867-2878`) via `game/field-ops-plan.ts:14-73`. Manual/AI see it only by reading the observation through `get_field_status`. |
| Map tint for risk zones | no | no | no | The farm board draws fields by crop and stage (`components/game/farm-board.tsx`), not stone load. |
| Scout action that reveals stones | no | no | no | `scout_field` covers weeds, insects and disease (`tools/registry/field-work.ts:698-703`); stone load is already visible from the initial texture draw (`engine/soil-grading.ts:229-260`), so there is nothing to reveal. |
| Harvest preview with dockage and strike chance | no | no | no | The harvest form exposes settings and speed (`tools/registry/field-work.ts:645-678`) but a dry run returns the work-order result, not a dockage/strike estimate (`tools/dry-run.ts:26-58`). |
| Root-crop lot card with bruise pct and dockage | no | no | no | `bruisePct` is stamped on the lot (`engine/harvest.ts:864-952`; `engine/crop-completion-harvest.ts:1306-1325`) but is not in `SaleableLotView` (`_elysia/app/src/protocol.ts:646-673`) nor in the inspection gauges (`game/lot-quality.ts:259-313`). |
| Machinery condition and downtime banner | partial | partial | partial | Equipment desk shows condition, `outOfService` and repair quotes (`components/game/equipment-desk.tsx:243,318-319,788`; dossier `game/machine-dossier.ts:235-262`); no list of blocked work orders. |
| Rock-strike event card with repair and downtime | partial | partial | partial | Engine posts the repair and condition loss (`engine/crop-completion-harvest.ts:268-340`), applies downtime (`:858-875`) and reports `rockIngestionDowntimeDays` (`:1422-1424`); no event card, and the outcome banner shows only code and message (`components/game/outcome-banner.tsx:194-240`). |
| Rock trap mitigation with payoff preview | no | no | no | `rockTrap.engaged` is read at harvest (`crop-completion-harvest.ts:858-862`; state `engine/state/land-state.ts:82`) but no tool or component ever sets it - the trap is unreachable for the player. |
| Speed / operator trade-off shown | partial | partial | partial | Ground speed and operator are harvest form inputs (`field-work.ts:664-677`; `game/action-catalog.ts:135-142`); no dockage or days trade-off is displayed. |
| Warnings: stony at speed, missing trap, shop wait | no | no | no | No frontend warning exists for any of the three; the stone-pick poor-condition notice is engine-only (`engine/crop-operations.ts:2041-2084`). |
| Clean-field comparison recap | no | no | no | No comparison is stored or shown after harvest. |
| Empty state | yes | n/a | n/a | "No stone survey reported for this field." (`field-pass-planner.tsx:236`). |

Legend: yes = a first-class path exists in that mode; partial = a generic form, preview, slice or transcript covers part of it; no = nothing in that mode.

## Gaps

- The survey is the only stone surface. `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick` and the after-pick risk are projected (`observe-views.ts:2867-2878`) and rendered well (`field-pass-planner.tsx:53-113`), but nothing connects them to the harvest that will actually pay the dockage.
- The harvest decision lacks its key numbers. Bruise dockage is `4% per stone-load class` (`engine/soil-grading.ts:336-340`) scaled 0.5x-1.5x by crop (`:324-332`), and strike probability is `10% per class` (`:342-350`), yet the harvest form shows none of it.
- The rock trap is dead UX: the engine honors `rockTrap.engaged` (`crop-completion-harvest.ts:858-862`) but there is no tool to fit or engage one, and no machinery card ever shows it.
- Rock strikes produce real money and downtime (`crop-completion-harvest.ts:283-340`; `harvest.ts:517-535`), but the player sees at most a machine marked out of service, with no causal card, no repair bill line and no list of blocked orders.
- Bruise is priced into the lot and then hidden: `bruisePct` reaches the lot (`harvest.ts:952`) and settlement (`crop-completion-harvest.ts:1132-1170`) but not the sale view, so the "mystery haircut" the prompt warns about survives.
- Stone-pick is the one mitigation a player can take (`action-catalog.ts:64-72`; `crop-operations.ts:2030-2084`), and its payoff is only visible as a load meter before the pass - not as dockage avoided.
- There is no cause attribution on a stony lot: nothing says "this lot docked because the field was load 3 at 9 kph".
- No "what if" comparison exists, so the student cannot learn that a slower pass or a picked field would have paid more.

## Proposed UX

- **Field stone card** (existing) gains a one-line consequence: "Load 2 of 1 - roots will bruise: about 8% dockage, 20% chance of a rock strike at this speed". The meter stays, the sentence does the teaching.
- **Harvest preview panel** inside the harvest form: expected dockage range in % and $/unit, strike chance, machine wear, and a `Protect` toggle (slower speed, trap if fitted) that recalculates live. Each line is labelled `estimate` and shows the inputs it used.
- **Rock-trap action** on the machinery card: fit/engage with cost, expected bruise reduction and a payback line. It is the missing control behind the existing engine seam.
- **Root-crop lot card**: bruise percentage, dockage in cents per unit and as a share of gross, net estimate, and an expander naming the field, stone load and harvest speed that caused it.
- **Rock-strike event card**: "The harvester hit rock on F-12", the repair cost, the downtime days, and the affected work orders with reschedule options; `Repair now` and `Rent a replacement` from the same card.
- **Downtime banner** on the equipment and crop desks that lists dependent orders, not just a machine state.
- **Post-harvest recap**: "A clean field would have paid $312 more" with the dockage it avoided, shown once and then available in the lot history.
- **Empty state** stays as it is; add the mitigation verbs when a survey exists.

Primary flow: Crop desk → stone survey → open harvest → preview dockage and strike risk → adjust speed / fit trap / pick stones → confirm → lot with bruise line → sale with dockage line → strike card if it happens → repair or rent.

## Data and server needs

- Add a harvest cost preview projection built from the same helpers as settlement: `stoneBruiseDockagePct`, `stoneDockageSensitivityForCrop`, `stoneDamageProbability` and the machine wear terms (`engine/soil-grading.ts:324-350`; `engine/crop-completion-harvest.ts:690-710`).
- Expose `bruisePct`, `stoneLoad` and the harvest settings on the harvest lot / sale view (`engine/harvest.ts:864-952`; `_elysia/app/src/protocol.ts:646-673`).
- Provide a rock-trap tool and project trap state on the machine card (`engine/state/land-state.ts:82`).
- Post a structured rock-strike record (field, machine, repair cents, downtime days, blocked order ids) instead of only ledger entries (`crop-completion-harvest.ts:283-340`).
- Project the machinery downtime and the work orders that depend on the machine (`engine/scheduler/work-orders.ts`).
- Stock a clean-field comparison at harvest for the recap.

## Accessibility

- Stone risk uses three labelled shapes with text (low / medium / high), not color alone.
- Dockage is shown as both a percentage and a money amount, with tabular figures and the player's currency.
- The strike card has a text summary; reduced motion skips any shake and the card appears fully formed.
- The protect toggle announces the recalculated dockage and strike chance in a live region.
- The harvest preview numbers are readable in the form's normal reading order, with units on every value.
- Keyboard path: farm map → field → Harvest → preview → confirm, with Escape returning to the field.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card (crop, stage, acres) and a machine condition badge, and knows harvest needs the harvester.
- **Likely misconception:** stones only hurt machines. Bruising cuts sale value without a strike, so the lot card must show the dockage line, not only a repair bill.
- **First success:** scout a stony field, slow the pass or pick stones, harvest, and see the bruise score on the lot with its dockage in cents per unit.
- **Teaching order:** risk badge → scouting/reading → speed trade-off → trap → strike and repair → dockage at sale. One new thing per harvest.
- **Safe practice:** a low-risk starter field, a preview that recalculates as speed or protection changes, and a practice sale of a bruised lot with the dockage explained.

## Usability risks

- **Reading "high stone risk" as a ban on harvesting** - prevention: the badge says risk, not prohibition, and lists mitigations; recovery: the preview recalculates strike chance and dockage as speed or trap changes.
- **Booking work orders while the harvester is down** - prevention: the downtime banner lists every dependent order; recovery: repair or rent from the same banner.
- **Trusting the bruise score as arbitrary** - prevention: the lot card shows dockage per unit and as a share of gross, with the cause; recovery: expand the line for the field, load and speed, and the clean-field recap.
- **Fitting a trap without seeing the payoff** - prevention: the upgrade preview shows cost against expected bruise reduction; recovery: defer until after a scout.

## Emotional experience and pacing

- **Before:** caution and curiosity - "is this field worth harvesting?"
- **During:** focus at the harvest confirm, where strike risk and dockage sit side by side.
- **After:** relief on a clean pass; fair frustration after a strike, with the repair bill explained rather than sprung.
- **Peak and ending:** the rock-strike card is the peak; the sale with the dockage line is the ending. Remove helplessness - there is always a mitigation or a repair path.

## Juice and feedback moments

- **Scout/survey reveal** (level 2): risk zones tint onto the field map and the badge fills; reduced motion: instant tint with a legend; sound: none.
- **Harvest preview toggle** (level 1): speed and trap changes update the dockage range and strike chance live; reduced motion: same; sound: none.
- **Rock strike** (level 3): the machine jolts, the condition bar drops, and the repair card slides in with its cost; reduced motion: static repair card with the cost; sound: a thud, opt-in.
- **Dockage on sale** (level 2): the bruise line counts down from gross to net; reduced motion: final numbers; sound: none.

## Open questions

- Is a low/medium/high badge enough to decide, or does the student need a stone-load number?
- Does a rock strike feel fair on a surveyed field, or does scouting need a clearer payoff first?
- Which mitigation do students reach for first, and does the UI put it where they look?

## Acceptance criteria

- [ ] Stone risk is visible before harvest and explained in one plain sentence.
- [ ] The harvest preview shows expected bruise dockage and rock-strike risk before commitment.
- [ ] The bruise dockage on the receipt equals the previewed dockage, or the preview shows a range and the reason for the final value.
- [ ] A rock strike produces a real repair cost and real downtime that blocks listed work orders.
- [ ] A mitigation (trap, speed, operator) shows its cost and expected reduction before it is applied.
- [ ] The player can always see which field and machine caused a loss.
- [ ] The result appears in the journal and inbox and links to the field, lot and machine.
- [ ] A clean-field comparison is available after a stony harvest.

## Core dependencies (out of scope)

- Stone distribution, rock-strike probability, bruise sensitivity and repair costs are engine calibration.
- Soil maps and field conditions come from the environmental and crops systems.
- Machine wear and downtime scheduling are machinery-system rules; the UI only presents them.
- A rock-trap acquisition path needs equipment catalog support.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The survey is the only stone surface. `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick` and the after-pick risk are projected (`observe-views.ts:2867-2878`) and rendered well (`field-pass-planner.tsx:53-113`), but nothing connects them to the harvest that will actually pay the dockage.
  - The harvest decision lacks its key numbers. Bruise dockage is `4% per stone-load class` (`engine/soil-grading.ts:336-340`) scaled 0.5x-1.5x by crop (`:324-332`), and strike probability is `10% per class` (`:342-350`), yet the harvest form shows none of it.
  - The rock trap is dead UX: the engine honors `rockTrap.engaged` (`crop-completion-harvest.ts:858-862`) but there is no tool to fit or engage one, and no machinery card ever shows it.
  - Rock strikes produce real money and downtime (`crop-completion-harvest.ts:283-340`; `harvest.ts:517-535`), but the player sees at most a machine marked out of service, with no causal card, no repair bill line and no list of blocked orders.
  - Bruise is priced into the lot and then hidden: `bruisePct` reaches the lot (`harvest.ts:952`) and settlement (`crop-completion-harvest.ts:1132-1170`) but not the sale view, so the "mystery haircut" the prompt warns about survives.
  - Stone-pick is the one mitigation a player can take (`action-catalog.ts:64-72`; `crop-operations.ts:2030-2084`), and its payoff is only visible as a load meter before the pass - not as dockage avoided.
  - There is no cause attribution on a stony lot: nothing says "this lot docked because the field was load 3 at 9 kph".
  - No "what if" comparison exists, so the student cannot learn that a slower pass or a picked field would have paid more.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
