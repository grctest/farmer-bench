# Barn and machine shed - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-36-barn-and-machine-shed.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the engine still carries real barn and shed assets (build specs, sq ft capacity, condition, storm and flood damage, a 20-head failed-barn capacity loss, housing and lay-up gates, repair and condition-priced sale), and the dashboard has moved part of the way: the storage desk now renders each structure as a named detail card with capacity used, condition, storm damage, flood protection, prep freshness, enabling tool and Prep/Protect/Repair buttons, and the storm path now re-checks shed condition before sparing a laid-up machine. What is still missing is the farmstead surface that makes the two structures places: no barn housing card with the failure consequence, no shed stored-machine list with cover status, no storm panel teaching the 40% cap and 15% flood exposure, no partial-versus-full repair quote, no build or sale dialog, and no structured cold-exposure comparison beside the machines.

## What the prompt asks for

- Make both structures real places with capacity, condition, damage and resale.
- Teach the barn as animal housing and the shed as machine protection.
- Make failure consequential: a failed barn loses 20 head of housing; a broken shed exposes machines.
- Show the storm cap (40%) and flood exposure (15%) honestly.
- Make repair a real, partial, paid process that clears storm damage only at full condition.
- Support sale and disposal at true condition.
- Guided Farm: Farmstead "Barn" and "Machine shed" cards, a build/repair chore, storm alerts, Holdings structures and a storm suggestion.
- Manual: structure tools (build, repair, protect, sell), lay-up and housing forms.
- AI cockpit: a trace of build, stock, lay-up, storm damage, repair and sale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Barn and shed as distinct assets | partial | partial | no | `build_structure` enumerates `barn` and `machine_shed` (`structures.ts:372`); build specs `infrastructure-assets.ts:347-366`; the storage card names the structure (`storage-desk.tsx:457`) |
| Capacity used (head, machines, sq ft) | partial | partial | no | housing gauges read raw `capacityHead` (`animals-desk.tsx:3197-3207`); shed occupancy and free sq ft exist only in the lay-up tool (`machinery-logistics.ts:1505-1513`, `:1586-1597`) |
| Condition, storm damage, flood exposure | partial | partial | no | storage detail rows (`storage-desk.tsx:417-433`); infrastructure structure rows carry no name (`protocol.ts:2296-2307`) |
| 40% storm cap and 15% flood exposure | no | no | no | engine constants `infrastructure-assets.ts:123`, `:126`; neither number is shown in the UI |
| Failed barn loses 20 head of housing | partial | partial | no | `FAILED_BARN_CAPACITY_LOSS_HEAD = 20` (`infrastructure-assets.ts:1166`), `barnCapacityLossHead` (`:1172-1176`), gate payload (`housing.ts:463-498`); no desk projects it |
| Build a barn or shed with a quote | no | partial | no | `build_structure` (`structures.ts:357-600`); $20,000 barn / $16,000 shed, 40/32 owner hours (`infrastructure-assets.ts:350-365`); no guided definition in `action-catalog.ts` |
| Repair (partial or full) | partial | partial | no | `repair_structure` (`machinery-repair.ts:499-647`), bounded gain `:570-577`, storm stamp scaled `:601-618`; Repair button on the storage card (`storage-desk.tsx:445-449`) |
| Protect from flood | partial | yes | no | `protect_flood_assets` (`infrastructure.ts:845-910`); guided action `protect-flood-assets` (`action-catalog.ts:1560-1565`) |
| Sell at true condition | no | partial | no | `sell_structure` prices condition-scaled resale less commission and transport (`structures.ts:175-183`, `:249-254`, `:340-352`); listed irreversible (`action-catalog.ts:2497-2513`) |
| House animals / lay up machines | partial | partial | no | `create_housing` / `move_herd` (`housing.ts:1092-1116`); Lay up button (`equipment-desk.tsx:1217-1234`) over `lay_up_machine` (`machinery-logistics.ts:1517-1634`) |
| Draw machines from lay-up | partial | partial | no | `draw_machine_from_layup` (`machinery-logistics.ts:1884-1957`) |
| Covered machines weather better, visibly | no | no | no | `machineStormSheltered` (`infrastructure-assets.ts:1449-1469`); comparator emitted only as a notice (`observe-views.ts:5151-5198`) |
| AI replay of a storm/repair year | no | no | partial | `start_work_order` is filed under the workers domain in the trace (`decision-trace.ts:54`); no structure/condition replay |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or engine text; no = absent.

## Gaps

- **No farmstead card.** Partly addressed: the storage desk now shows a named structure detail with capacity, condition, storm damage, flood protection, prep freshness and actions (`storage-desk.tsx:374-517`; fields `protocol.ts:1531-1548`). Still missing: one farmstead surface that pairs the barn's housing role with the shed's machine role, and the infrastructure structure rows remain bare ids without a name (`protocol.ts:2296-2307`).
- **The 20-head failure consequence is invisible until a move is refused.** The gate reports `failedBarns`, nominal and usable capacity (`housing.ts:468-497`), and the engine counts failed barns (`infrastructure-assets.ts:1156-1176`), but the housing gauge still sums raw `capacityHead` (`animals-desk.tsx:3183-3206`) and no card projects the loss.
- **Storm and flood numbers are never taught.** The 40% storm cap and 15% flood exposure (`infrastructure-assets.ts:123`, `:126`) exist only in engine code; the storage card shows a bare percentage and a protected/not-protected word (`storage-desk.tsx:417-433`).
- **Repair is gated behind a hidden construct workflow.** `repair_structure` refuses unless a completed loader construct order is bound to the structure (`machinery-repair.ts:522-561`); no screen explains that chain before the refusal, though the storage card's button carries the action reason in its title (`storage-desk.tsx:508-510`).
- **Partial versus full repair is not a real choice.** The tool takes one bounded `conditionGain` (default 20, capped by the published max, `machinery-repair.ts:562-577`) and offers no split quote with the storm-damage consequence of each option.
- **Stored machines are listed by machine id only.** The winter lay-up line prints ids (`equipment-desk.tsx:1109-1117`), and the shed never lists its contents with lay-up dates or a condition trend while stored.
- **The cold-soak comparison is only a generic notice.** `MACHINE_COLD_EXPOSURE_COMPARATOR` now carries "exposed loss X% vs laid-up Y% (avoided Z%)" (`observe-views.ts:5151-5198`) and appears through the notices tab (`journal-panel.tsx:166`), but no shed or machine card reads it as a comparison.
- **Sale is buried and irreversible.** `sell_structure` (`structures.ts:187-356`) has no card, and its concrete refusals - in-use structure, diesel delivery in transit, housed herd, sheltered machine (`structures.ts:51-172`, `:106-115`) - are invisible before the form.
- **Build is a specialist form.** There is no Guided Farm build chore, so the barn/shed specs and the sq ft stepper ($20,000 / 40 h and $16,000 / 32 h, `infrastructure-assets.ts:350-365`) are only seen inside the tool schema.
- **Storm cover is now honest (fixed).** A laid-up machine is spared only while the shed actually stands (`machineStormSheltered` re-checks the shed's condition, `infrastructure-assets.ts:1449-1469`, used at `:1496-1499`); the UI still does not say it.
- **(new) The storage status chip disagrees with the engine's failure line.** The chip calls a structure "Failed" only at condition <= 0 or storm damage >= 50% (`storage-desk.tsx:114-126`) and otherwise returns "Healthy" (`:127-148`), while the engine treats a structure as failed at condition <= 20 (`infrastructure-service.ts:27`, used `infrastructure-assets.ts:460`, `:570`). A barn at 15% can read Healthy while the engine refuses housing in it.
- **(new) The flood card only shows structures that are already cold stores or protected.** The filter is `coldStore === true || floodProtected` (`security-desk.tsx:145-149`), so a storm-damaged barn or shed is absent from the very card that carries structure condition and resale (`:344-378`), and its storm badge appears only when `cause === 'flood'` (`:372-376`).

## Proposed UX

- **Farmstead card** in Holdings with two structure cards side by side: name, floor area, condition bar, storm damage %, flood exposure with protected-through day, capacity used (head housed / machines stored / free sq ft), resale, and a status chip that keeps condition, storm and occupancy separate.
- **Barn detail:** a housing capacity bar by head, the herds inside, and a consequence note: "If this barn fails: -20 head of housing - herds above capacity take a condition penalty each day." The note is the teaching, not a hidden error.
- **Shed detail:** stored machines with lay-up date, cover status, condition now and the stored-condition trend, plus free slots ("2 of 6 stalls free") and the cold-exposure comparison sentence.
- **Repair dialog:** condition now -> after, cost, days, storm damage remaining, and an explicit line "storm damage clears only at 100% condition"; if a loader construct order is required, the dialog says so and links to it.
- **Storm panel:** forecast severity, expected damage up to the 40% cap (not always the cap), flood exposure up to 15%, protection cost and the protection window.
- **Sale dialog:** condition-based price, commission and transport, and a "what happens to contents" block with the concrete refusal reasons.
- **Build dialog:** barn or shed, floor area stepper capped at the published spec, cash and owner-hour quote, and the resale basis.
- **Primary flow:** notice a storm forecast -> open the farmstead card -> protect the shed -> repair the barn -> house or lay up -> read the receipt.
- **Mode labels:** guided structure work `Guided Farm · Human`, a contractor build `Human + advisor`, the replay `AI`.

## Data and server needs

- Extend the infrastructure structure rows (`protocol.ts:2296-2307`) with `name`, `capacity`, `capacityUnit`, `used`, `failed`, `resaleValueCents` and the linked housing or laid-up machines.
- Project `failedBarns` and the usable head loss into the housing view so the gauge and the move form agree (`housing.ts:463-498`; `animals-desk.tsx:3183-3206`).
- Publish the `MACHINE_COLD_EXPOSURE_COMPARATOR` values into the machinery or shed desk (`observe-views.ts:5151-5198`).
- Add shed occupancy (machines, free sq ft) and `SHED_SQ_FT_PER_IMPLEMENT` to the structure view (`machinery-logistics.ts:1505-1513`).
- Return a repair quote split (condition gain, storm damage before/after, cost, days) from `repair_structure` before commit (`machinery-repair.ts:562-618`).
- Surface the storm and flood caps as labelled engine constants in the structure view, not client-side copies.
- Keep sale and protection notices linked to the structure id so the receipt can name it.

## Accessibility

- Keyboard: capacity steppers, repair options, sale confirm and the Protect dialog are reachable and focus-trapped with Escape and focus return.
- Condition, storm and flood are shown as text plus bar; the status chip never relies on colour.
- Units: sq ft, head, %, $, days, always in the line.
- Storm alerts are sentences, not colour-only badges.
- Reduced motion: weather effects settle instantly; the bar jumps to its value.
- Screen readers get `role="meter"` values on capacity and condition bars with unit-bearing text (`storage-desk.tsx:474-487`).
- At 360 px the two structure cards stack, the dialogs scroll internally, and no horizontal overflow appears.

## Player mental model and learnability

- **Prerequisites:** the student knows animals need housing and machines need cover, and that structures have a condition.
- **Likely misconception:** a repaired structure is fully protected. Storm damage only clears at 100% condition (`machinery-repair.ts:601-618`); the repair dialog must say so before the quote.
- **First success:** house one herd in the barn, lay up one machine in the shed, and see both capacity bars and condition chips update.
- **Teaching order:** capacity -> condition and storm exposure -> housing versus lay-up -> repair -> resale.
- **Safe practice:** a mild first storm season with one structure lets the student watch damage and repair without losing animals.

## Usability risks

- **Overstocking the barn** - prevention: the stepper caps at usable head and shows the reduced capacity beside the herd; recovery: "Barn holds 40 head - you tried to house 48" plus destock or expand.
- **Assuming a partial repair clears storm damage** - prevention: the repair dialog separates condition gain from storm-damage clearing; recovery: the card keeps the storm % until a full repair and the receipt says why.
- **Leaving machines outside for winter** - prevention: an uncovered-machine chip shows the extra winter wear and the avoided-loss line; recovery: lay up from the shed card and watch the condition trend.
- **Reading the 40% cap as a guarantee** - prevention: the storm panel shows expected damage up to the cap; recovery: the receipt states damage, cap and NAV change.
- **A full barn read as a healthy barn** - prevention: capacity, condition and storm are three separate chips; recovery: the consequence note says what a failure would cost in head.
- **Trust risk: a stored machine assumed safe from a storm** - prevention: the shed detail shows shed condition beside the stored list; recovery: post-storm condition trend and repair.
- **(new) A low-condition structure read as healthy** - prevention: the status chip uses the engine's 20% failure line (`infrastructure-service.ts:27`); recovery: the chip names repair when condition is at or below it.

## Emotional experience and pacing

- **Before:** quiet competence and responsibility for the farmstead.
- **During:** steady management that sharpens when a storm forecast appears.
- **After:** relief after a protected storm; resolve after damage.
- **Peak and ending:** the storm receipt is the peak; the restored condition bar and resale value are the ending. Remove the feeling of discovering damage by error message.

## Juice and feedback moments

- **Housing confirm** (level 2): the barn capacity bar fills by head and the herd chip appears; reduced motion: instant fill; sound: barn door, opt-in.
- **Storm alert** (level 2): a dark cloud crosses the farmstead card and the damage percentage lands on both structures; reduced motion: static receipt; sound: wind, opt-in.
- **Repair complete** (level 2): the condition bar rises to the new value and the storm chip clears only at 100%; reduced motion: final bar; sound: hammer, opt-in.
- **Sale** (level 1): the resale value and fees show before confirm; reduced motion: same; sound: none.

## Open questions

- Does a student feel the 20-head loss without actually losing animals in the first failure?
- Is the 40% storm cap better taught by one big storm or several small ones?
- Which structure should the tutorial start with, barn or shed, for a student who owns neither?

## Acceptance criteria

- [ ] A student can build, house, lay up, repair and sell without JSON.
- [ ] Barn and shed are distinct assets with distinct roles and cards.
- [ ] The 20-head failure loss is visible before it happens and consequential when it does.
- [ ] Storm damage respects the 40% cap and flood exposure the 15% level, both labelled.
- [ ] Covered machinery weathers better than uncovered, with the difference shown.
- [ ] Partial repair is honest; storm damage clears only at full condition.
- [ ] Resale prices actual condition and removes the asset.
- [ ] No raw structure or machine id appears; herds, machines and structures are picked by name and state.
- [ ] Head count is bounded by usable capacity and the exact overflow is shown before confirming.
- [ ] The repair and sale dialogs end in a receipt with condition before/after, cost and NAV change.
- [ ] A test asserts a barn at capacity refuses one more head and the message names the exact count.

## Core dependencies (out of scope)

- Storm/flood damage math and structure-failure rules live in the engine.
- Insurance and capacity-loss interactions with livestock systems are engine-side.
- Whether a partial repair is a separate priced option or one bounded gain is an engine repair-model decision; the UI must show exactly what the tool settles.
