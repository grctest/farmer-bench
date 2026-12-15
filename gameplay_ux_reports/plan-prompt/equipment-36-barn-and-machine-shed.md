# Barn and machine shed - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-36-barn-and-machine-shed.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine has real barn and shed assets with capacity, condition, storm and flood damage, a 20-head barn failure penalty, housing and lay-up gates, repair and sale, but the dashboard exposes them only as generic structure rows in the flood path or the storage list, with no farmstead card, no housing consequence note, no stored-machine list and no build/repair/sale flow on one surface.

## What the prompt asks for

- Make both structures real places with capacity, condition, damage and resale.
- Teach the barn as animal housing and the shed as machine protection.
- Make failure consequential: a failed barn loses 20 head of housing; a broken shed exposes machines.
- Show the 40% storm cap and the 15% flood exposure honestly.
- Make repair a real, partial, paid process that clears storm damage only at full condition.
- Support sale and disposal at true condition.
- Guided Farm: Farmstead "Barn" and "Machine shed" cards, build/repair chore, storm alerts, Holdings list, a storm suggestion.
- Manual: structure tools (build, repair, protect, sell), lay-up and housing forms.
- AI cockpit: trace of build, stock, lay-up, storm damage, repair and sale.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Barn and shed as distinct assets | partial | partial | no | `build_structure` enum barn / machine_shed (`structures.ts:345-364`); both appear as generic structures (`protocol.ts:2160-2171`) |
| Capacity used (head, machines, sq ft) | partial | partial | no | housing gauges (`animals-desk.tsx:2882-2904,3060-3110`); shed capacity only enforced in the lay-up tool (`machinery-logistics.ts:1535-1561`) |
| Condition, storm damage, flood exposure | partial | partial | no | structure view fields (`protocol.ts:2160-2171`); rendered only in the flood-path list (`security-desk.tsx:343-376`) |
| 40% storm cap and 15% flood exposure | no | no | no | engine constants (`infrastructure-assets.ts:122,125`); neither number is shown in the UI |
| Failed barn loses 20 head of housing | partial | partial | no | engine (`infrastructure-assets.ts:1174-1185`; `housing.ts:467-500`); the refusal data carries it but no desk projects it |
| Build a barn or shed with a quote | partial | yes | no | `build_structure` is specialist-only (`action-catalog.ts:2675-2701`); specs `infrastructure-assets.ts:349-384` |
| Repair (partial or full) | partial | partial | no | `repair_structure` (`machinery-repair.ts:498-640`) requires a completed loader construct order; a generic Repair button appears on storage rows (`storage-desk.tsx:623-625,447-451`) |
| Protect from flood | partial | yes | no | `protect_flood_assets` (`infrastructure.ts:847`); guided action `protect-flood-assets` (`action-catalog.ts:1554-1562`) |
| Sell at true condition | no | partial | no | `sell_structure` (`structures.ts:176-341`) is irreversible (`action-catalog.ts:2490-2508`) and has no card |
| House animals / lay up machines | partial | partial | no | `create_housing`/`move_herd` (`housing.ts:1095-1114`); guided Lay up button (`equipment-desk.tsx:1222-1240`) |
| Draw machines from lay-up | partial | partial | no | `draw_machine_from_layup` (`machinery-logistics.ts:1938-2016`) |
| Covered machines weather better, visibly | no | no | no | comparator exists (`observe-views.ts:5170-5195`) and is not rendered in `_astro` |
| AI replay of a storm/repair year | no | no | partial | domain trace only (`decision-trace.ts:20-101`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list, log or engine text; no = absent.

## Gaps

- **No farmstead card.** The barn and shed have no home surface: they appear as storage structures (`storage-desk.tsx:655-760`) or only when flood-exposed (`security-desk.tsx:343-376`), and the infrastructure projection carries no capacity, name or stored contents (`protocol.ts:2160-2171`).
- **The 20-head failure consequence is invisible until a move is refused.** `housing.ts:480-500` reports `failedBarns` and the reduced capacity in an error payload; the housing gauges subtract nothing (`animals-desk.tsx:2882-2904`).
- **Storm and flood numbers are never taught.** The 40% cap and 15% exposure (`infrastructure-assets.ts:122,125`) exist only in engine code; the card shows a bare percentage.
- **Repair is gated behind a hidden construct workflow.** `repair_structure` refuses unless a completed loader construct order is bound (`machinery-repair.ts:520-560`), and no screen explains that chain before the refusal.
- **Partial versus full repair is not a real choice.** The engine applies a bounded condition gain and clears storm damage only through its own rules; the UI offers one generic Repair button with no quote split.
- **Stored machines are listed by machine id only.** The shed's contents live in the machinery list (`equipment-desk.tsx:1114-1125`), not beside the shed, and the condition trend while stored is not shown.
- **The cold-soak comparison is unrendered.** The engine publishes "exposed loss X% vs laid-up Y% (avoided Z%)" (`observe-views.ts:5184-5191`) and no component reads it.
- **Sale is buried and irreversible.** `sell_structure` is a specialist tool; its in-use refusals (housed herd, sheltered machine, pending diesel delivery, `structures.ts:60-155`) are good copy but invisible before the form.
- **Build is a specialist form.** No Guided Farm build chore exists; the specs ($20,000 barn / $16,000 shed, 40/32 owner hours, `infrastructure-assets.ts:349-384`) are only visible inside the tool schema.

## Proposed UX

- **Farmstead card** in Holdings with two structure cards side by side: name, floor area, condition bar, storm damage %, flood exposure with protected-through day, capacity used (head housed / machines stored / free sq ft), resale, and a status chip that keeps condition, storm and occupancy separate.
- **Barn detail:** a housing capacity bar by head, the herds inside, and a consequence note: "If this barn fails: -20 head of housing - herds above capacity take a condition penalty each day." The note is the teaching, not a hidden error.
- **Shed detail:** stored machines with lay-up date, cover status, condition now and the stored-condition trend, plus free slots ("2 of 6 stalls free").
- **Repair dialog:** condition now -> after, cost, days, storm damage remaining, and an explicit line "storm damage clears only at 100% condition"; if a loader construct order is required, the dialog says so and links to it.
- **Storm panel:** forecast severity, expected damage up to the 40% cap (not always the cap), flood exposure up to 15%, protection cost and the protection window.
- **Sale dialog:** condition-based price, commission and transport, and a "what happens to contents" block with the concrete refusal reasons.
- **Build dialog:** barn or shed, floor area stepper capped at the published spec, cash and owner-hour quote, and the resale basis.
- **Primary flow:** notice a storm forecast -> open the farmstead card -> protect the shed -> repair the barn -> house or lay up -> read the receipt.
- **Mode labels:** guided structure work `Guided Farm · Human`, a contractor build `Human + advisor`, the replay `AI`.

## Data and server needs

- Extend the infrastructure structure rows (`protocol.ts:2160-2171`) with `name`, `capacity`, `capacityUnit`, `used`, `failed`, `resaleValueCents`, `cause` and the linked housing or laid-up machines.
- Project `failedBarns` and the usable head loss into the housing view so the gauge and the move form agree (`housing.ts:467-500`).
- Publish the `MACHINE_COLD_EXPOSURE_COMPARATOR` values into the machinery desk (`observe-views.ts:5170-5195`).
- Add shed occupancy (machines, free sq ft) and the `SHED_SQ_FT_PER_IMPLEMENT` footprint to the structure view (`machinery-logistics.ts:1535-1561`).
- Return a repair quote split (condition gain, storm damage before/after, cost, days) from `repair_structure` before commit (`machinery-repair.ts:520-620`).
- Surface the storm and flood caps as labelled engine constants in the structure view, not client-side copies.
- Keep sale and protection notices linked to the structure id so the receipt can name it.

## Accessibility

- Keyboard: capacity steppers, repair options, sale confirm and the Protect dialog are reachable and focus-trapped with Escape and focus return.
- Condition, storm and flood are shown as text plus bar; the status chip never relies on colour.
- Units: sq ft, head, %, $, days, always in the line.
- Storm alerts are sentences, not colour-only badges.
- Reduced motion: weather effects settle instantly; the bar jumps to its value.
- Screen readers get `role="meter"` values on capacity and condition bars with unit-bearing text.
- At 360 px the two structure cards stack, the dialogs scroll internally, and no horizontal overflow appears.

## Player mental model and learnability

- **Prerequisites:** the student knows animals need housing and machines need cover, and that structures have a condition.
- **Likely misconception:** a repaired structure is fully protected. Storm damage only clears at 100% condition; the repair dialog must say so before the quote.
- **First success:** house one herd in the barn, lay up one machine in the shed, and see both capacity bars and condition chips update.
- **Teaching order:** capacity -> condition and storm exposure -> housing versus lay-up -> repair -> resale.
- **Safe practice:** a mild first storm season with one structure lets the student watch damage and repair without losing animals.

## Usability risks

- **Overstocking the barn** - prevention: the stepper caps at usable head and shows the reduced capacity beside the herd; recovery: "Barn holds 40 head - you tried to house 48" plus destock or expand.
- **Assuming a partial repair clears storm damage** - prevention: the repair dialog separates condition gain from storm-damage clearing; recovery: the card keeps the storm % until a full repair and the receipt says why.
- **Leaving machines outside for winter** - prevention: an uncovered-machine chip shows the extra winter wear and the avoided-loss line; recovery: lay up from the shed card and watch the condition trend.
- **Reading the 40% cap as a guarantee** - prevention: the storm panel shows expected damage up to the cap; recovery: the receipt states damage, cap and NAV change.
- **A full barn read as a healthy barn** - prevention: capacity, condition and storm are three separate chips; recovery: the consequence note says what a failure would cost in head.
- **Trust risk: a stored machine assumed safe from a storm** - prevention: the shed detail shows shed condition beside the stored list and promises no protection the engine does not give; recovery: post-storm condition trend and repair.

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
- The storm path may currently spare laid-up machines without rechecking shed condition; the UI must not promise protection the engine does not give.
- A true partial-repair choice would be an engine repair model change; today the gain is bounded by the construct order.
- Insurance and capacity-loss interactions with livestock systems are engine-side.
