# Barn and machine shed - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-36-barn-and-machine-shed.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - build, house, lay-up, repair, protect and sell tools exist, but neither structure has a card or detail view, so capacity, storm caps, flood exposure and the 20-head failure consequence are never shown to the player.

## What the prompt asks for

- Make the barn and machine shed real places with capacity, condition, damage and resale.
- Teach the barn as animal housing and the shed as machine protection.
- Make failure consequential: a failed barn loses 20 head of housing; a broken shed exposes machines.
- Show the 40% storm cap and the 15% flood exposure honestly.
- Make repair a real, partial, paid process that clears storm damage only at full condition.
- Support sale/disposal at true condition, including what happens to stored contents.
- Guided Farm: Farmstead cards, "Build/repair" chores, storm alerts, journal, Holdings structures list, and the suggestion "Storm coming - protect the shed".
- Manual: structure tools (build, repair, protect, sell), lay-up and housing forms.
- AI cockpit: a trace of build, stock, lay-up, storm damage, repair and sale.
- Feedback before/during/after, overstock, uncovered-machine, partial-repair and protection messages.
- Accessibility: keyboard capacity steppers and repair/sale dialogs, text-plus-bar condition, units sq ft/head/%/$/days, sentence alerts, reduced motion, screen-reader bars.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Barn and shed as distinct assets with cards | partial | partial | no | `build_structure` enum includes `barn` and `machine_shed` (`structures.ts:345-372`, build branch `structures.ts:493-575`); records appear in a generic grouped list (`equipment-desk.tsx:668-684`) and structure cards (`storage-desk.tsx:319-361`) |
| Card fields: square footage, condition, storm damage, flood exposure, capacity used, resale, status | partial | partial | no | Structure cards show name, free capacity, gauge and condition only (`storage-desk.tsx:319-361`); `stormDamagePct` and `floodProtected` are projected (`protocol.ts:832-833`) but not rendered; resale is absent |
| Barn detail: housing bar, herds housed, "-20 head if it fails" | partial | partial | no | Housing capacity bar exists in the animals desk (`animals-desk.tsx:868-900,1001-1030`) and `housings` carries capacity and condition (`observation.ts:1177-1194`); `barnCapacityLossHead` (`infrastructure-assets.ts:1162-1182`) is never projected |
| Shed detail: stored machines, lay-up dates, cover status, condition trend | partial | partial | no | `lay_up_machine` (`machinery-logistics.ts:1567`), `unlay_machine` (`1805`) and `draw_machine_from_layup` (`1938`) exist; the equipment desk lists machines flat with no shed grouping or lay-up dates |
| Repair dialog: partial vs full, cost, days, "storm damage clears at 100%" | partial | partial | no | `repair_infrastructure_asset` (`infrastructure.ts:274`) opens a generic form; no split, quote or explanation |
| Storm/protection panel: forecast, exposure, cost, projected damage | partial | partial | no | `protect_flood_assets` (`infrastructure.ts:818`); weather forecast is in context; no panel joins them |
| Sale dialog: condition price, fees, fate of stored contents | partial | partial | no | `sell_structure` (`structures.ts:176`) is a generic form with no stored-contents preview |
| Overstock, uncovered, partial-repair and protection messages | partial | partial | no | `HOUSING_CAP_EXCEEDED` has plain copy (`language.ts:31`); the other messages have no codes |
| AI cockpit storm/repair year replay | no | no | no | Decision trace groups tool calls by round only (`decision-trace.ts:166-243`) |
| Unified asset watch across barn, shed and machines | no | no | no | `assetWatch` is built in the engine (`observe.ts:2633`) but never projected to the client |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- Structures have no home of their own. They appear as one kind among many in the equipment list (`equipment-desk.tsx:321-331,668-684`) and as anonymous capacity bars in Storage (`storage-desk.tsx:319-361`); there is no "Farmstead" card that names the barn and shed as places.
- The failure consequence is engine-only. `FAILED_BARN_CAPACITY_LOSS_HEAD = 20` and `barnCapacityLossHead` exist (`infrastructure-assets.ts:1162-1182`), but the housing projection carries only id, name, capacity and condition (`observation.ts:1177-1194`), so the player never sees the risk before it lands.
- Storm and flood are projected and dropped. `StorageStructureView` includes `stormDamagePct` and `floodProtected` (`protocol.ts:832-833`), yet the card renders just condition and grain-risk badges (`storage-desk.tsx:345-358`).
- Repair is one undifferentiated verb. The engine distinguishes condition repair from storm-damage clearing, but the form shows neither the split nor the "only at 100%" rule, so a partial repair reads as a full fix.
- Lay-up is a tool, not a state. There is no shed roster with machine names, lay-up dates, cover status or a condition trend while stored, and the machine list does not say which machines are under cover.
- Protection has no decision surface. `protect_flood_assets` exists but is not paired with the 15% exposure, the storm forecast or a projected-damage number.
- Sale hides contents. `sell_structure` does not show what happens to housed animals or stored machines before confirmation.
- The 40% storm cap is never stated, so damage can read as arbitrary when it stops rising.
- The asset-watch list, which already unifies structures, pumps and machines (`observe-views.ts:1948-2066`), is not surfaced at all.

## Proposed UX

- **Farmstead card** in the Equipment desk and as a Guided Farm suggestion target: two rows (Barn, Machine shed) with name and ID, square footage, condition bar with number, storm-damage chip capped at 40%, flood-exposure chip (15%) with a protect state, capacity used, resale value and a status chip (`OK / Watch / Damaged / Failed`).
- **Barn detail**: a housing bar by head with the herds housed, headroom, and a consequence note - "If this barn fails: -20 head of housing" - plus condition, storm damage and resale.
- **Shed detail**: a roster of stored machines with lay-up date, cover status and each machine's condition trend while stored; uncovered machines appear below with an "outside - extra winter wear" chip and a `Lay up` button.
- **Repair dialog**: condition before -> after, the storm-damage portion as a separate row that stays until 100%, materials, labour, days, cost and resale after. The verb reads `Repair structure`; the loader repair stays a separate `Repair machine` link.
- **Storm/protection panel**: tonight's forecast, exposure, current protection, `Protect` cost, and expected damage with and without protection ("expected 0-40%, cap 40%").
- **Sale dialog**: condition-based price, fees, net proceeds, and a plain line about housed head or stored machines ("3 machines return to the yard").
- **Primary flow:** amber structure chip -> Farmstead card -> row -> repair or protect preview -> confirm -> receipt (condition, damage, resale, NAV) -> next structure.
- **Mode labels:** build/repair reads `Guided Farm · Human`; a contractor-built shed reads `Human + advisor`; the cockpit replay reads `AI`.

## Data and server needs

- Project the engine `assetWatch` rows (`observe.ts:2633`, kinds at `observe-views.ts:1948-1976`) into `TurnContext` so one list carries structure service state, affects and enabling tools.
- Extend the structure view (`protocol.ts:832-833`, `StorageStructureView`) with `kind`, `sqFt`, `resaleValueCents`, `failed`, `stormCapPct`, `floodExposurePct`, `capacityHead` and `enablingTool`.
- Add `housingCapacityLossHead` to the housing or structure projection from `barnCapacityLossHead` (`infrastructure-assets.ts:1162-1182`) so the client never re-derives the 20 head.
- Add a shed roster projection: machine id, name, lay-up day, covered, condition, condition delta while stored.
- Add named preview details to `repair_infrastructure_asset` (`infrastructure.ts:274`), `protect_flood_assets` (`infrastructure.ts:818`), `build_structure` (`structures.ts:345`) and `sell_structure` (`structures.ts:176`), including the storm-cap split and stored-contents outcome.
- Keep the 40% cap and 15% exposure as server constants echoed in the payload; the UI must not hard-code them.
- No new route: the session observation and existing infrastructure tools carry the data.

## Accessibility

- Keyboard: structure rows are buttons; capacity steppers and repair options are native controls with visible focus; the sale dialog traps focus and returns it on close.
- Condition and damage are text plus bar ("Condition 68%", "Storm damage 18% of 40% cap"), never colour alone.
- Units are explicit: sq ft, head, %, $, days.
- Alerts are full sentences.
- Reduced motion: the storm effect is a static receipt; bars update without tweening.
- Bars expose `role="meter"` with aria-valuenow/min/max and a label.

## Player mental model and learnability

- **Prerequisites:** the student knows animals need housing, machines need cover, and structures have condition.
- **Likely misconception:** a repaired structure is fully protected. Storm damage only clears at 100% condition; the repair dialog must say so before the quote.
- **First success:** house one herd in the barn, lay up one machine in the shed, and watch both capacity bars and condition chips update.
- **Teaching order:** capacity -> condition and storm exposure -> housing versus lay-up -> partial versus full repair -> resale.
- **Safe practice:** a mild first storm season with one structure lets the student watch damage and repair without losing animals.

## Usability risks

- **Overstocking the barn** - prevention: the capacity stepper caps at capacity and shows "40 head" beside the herd; recovery: "Barn holds 40 head - you tried to house 48" with destock or expand choices.
- **Assuming a partial repair clears storm damage** - prevention: the repair dialog separates condition repair from storm-damage clearing; recovery: the card keeps the storm-damage % until a full repair and the receipt says why.
- **Leaving machines outside for winter** - prevention: an uncovered-machine chip shows the extra winter wear; recovery: lay up from the shed card and watch the condition trend while stored.
- **Trust risk: reading the 40% cap as a guarantee** - prevention: the storm panel shows expected damage up to the cap, not always the cap; recovery: the receipt states damage, cap and NAV change.

## Emotional experience and pacing

- **Before:** quiet competence and responsibility for the farmstead.
- **During:** steady management that sharpens when a storm forecast appears.
- **After:** relief after a protected storm; resolve after damage.
- **Peak and ending:** the storm receipt is the peak; the restored condition bar and resale value are the ending. Remove the feeling of damage appearing from nowhere.

## Juice and feedback moments

- **Housing confirm** (level 2): the barn capacity bar fills by head and the herd chip appears; reduced motion: instant fill; sound: barn door, opt-in.
- **Storm alert** (level 2): a dark cloud crosses the farmstead card and the damage % lands on both structures; reduced motion: static receipt; sound: wind, opt-in.
- **Repair complete** (level 2): the condition bar rises to the new value and the storm chip clears only at 100%; reduced motion: final bar; sound: hammer, opt-in.
- **Sale** (level 1, decision surface): resale value and fees show before confirm; reduced motion: same; sound: none.

## Open questions

- Does a student feel the 20-head housing loss without actually losing animals in the first failure?
- Is the 40% storm cap better taught by one big storm or several small ones?
- Which structure should the tutorial start with, barn or shed, for a student who owns neither?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build, house, lay up, repair and sell without JSON.
- [ ] Barn and shed are distinct assets with distinct roles.
- [ ] The 20-head failure loss is visible and consequential.
- [ ] Storm damage respects the 40% cap and flood exposure the 15% level.
- [ ] Covered machinery weathers better than uncovered.
- [ ] Partial repair is honest; storm damage clears only at full condition.
- [ ] Resale prices actual condition and removes the asset.
- [ ] Sale shows what happens to housed animals and stored machines.

## Core dependencies (out of scope)

- Storm/flood damage math, the 40% cap and structure failure rules live in the engine.
- The storm path may currently spare laid-up machines without rechecking shed condition; the UI must not promise protection the engine does not give.
- Insurance and capacity-loss interactions with livestock systems are engine-side.
- Build pricing and the condition/resale basis are engine and catalog facts.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - loader bay
- **Still open** (this report's own Gaps):
  - Structures have no home of their own. They appear as one kind among many in the equipment list (`equipment-desk.tsx:321-331,668-684`) and as anonymous capacity bars in Storage (`storage-desk.tsx:319-361`); there is no "Farmstead" card that names the barn and shed as places. - still open
  - The failure consequence is engine-only. `FAILED_BARN_CAPACITY_LOSS_HEAD = 20` and `barnCapacityLossHead` exist (`infrastructure-assets.ts:1162-1182`), but the housing projection carries only id, name, capacity and condition (`observation.ts:1177-1194`), so the player never sees the risk before it lands. - still open
  - Storm and flood are projected and dropped. `StorageStructureView` includes `stormDamagePct` and `floodProtected` (`protocol.ts:832-833`), yet the card renders just condition and grain-risk badges (`storage-desk.tsx:345-358`). - still open
  - Repair is one undifferentiated verb. The engine distinguishes condition repair from storm-damage clearing, but the form shows neither the split nor the "only at 100%" rule, so a partial repair reads as a full fix. - still open
  - Lay-up is a tool, not a state. There is no shed roster with machine names, lay-up dates, cover status or a condition trend while stored, and the machine list does not say which machines are under cover. - still open
  - Protection has no decision surface. `protect_flood_assets` exists but is not paired with the 15% exposure, the storm forecast or a projected-damage number. - still open
  - Sale hides contents. `sell_structure` does not show what happens to housed animals or stored machines before confirmation. - still open
  - The 40% storm cap is never stated, so damage can read as arbitrary when it stops rising. - still open
  - The asset-watch list, which already unifies structures, pumps and machines (`observe-views.ts:1948-2066`), is not surfaced at all. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
