# Nursery transplant hand-off - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/102-transplant-nursery-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Nursery card already shows bounded batches with a ready window, a night-cold establishment estimate, a frost gate and a stand reconciliation (`nursery-card.tsx:88-345`), but there is no Bench screen or Nursery map tile, the plant-out batch field is not fed from the tray list, there is no discard path or two-cycle economics, and the hand-off receipt is the generic action receipt.

## What the prompt asks for

- Raise bounded batches with a unique id, a cell cap, a ready date and an expiry, all readable at a glance.
- Hand off a ready batch into a real planting work order that binds machine and crew - never a silent fallback to direct seed.
- Readiness and expiry alerts that name the enabling action, not only a warning.
- Respect the planting window: the forecast decides the hand-off night, and a missed window fails without destroying the tray or the field.
- Replant honestly: a thin stand recommendation is a real state, not a hidden penalty.
- Learn the economics: plug cost, labour and lost-batch risk against the established crop's sale over two cycles, with "not enough settled data" where the engine has none.
- Screen furniture: a Nursery card, a Bench with Tray/Ready/Windows/Season tabs, a plant-out dialog, an alert card, a weather strip, a field stand card and suggestion cards.
- Accessibility: full keyboard path, status that never relies on colour, units with tabular figures, a text weather summary, reduced motion, and first-use explanations of plug, cell, establishment bonus and stand.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Nursery card on the map or a Bench screen | partial | n/a | n/a | `NurseryCard` renders only inside the Fields and Crops desks (`field-desk.tsx:1452`, `crop-desk.tsx:2050`); the farm map has an Apiary tile but no Nursery tile (`farm-board.tsx:360-404`) |
| Bench header: trays, cells used, ready, expiring, next window | partial | no | no | One muted line prints batch count, ready count and "establishment is an estimate" (`nursery-card.tsx:75-81`); no tray count, cell total or next window |
| Batch card: crop, cells, dates, field, status chip | partial | partial | partial | Crop badge, mono id, ready/window-closed chip, nursery field, plugs, health, window range and days left (`nursery-card.tsx:113-174`); no sown date (not in `TransplantBatchState`, `src/farmbench/engine/transplants.ts:71-81`) and no per-tray cap |
| Establishment estimate, labelled | yes | yes | n/a | `MetricGauge ... estimate` with "Expected establishment (health x night cold)" (`nursery-card.tsx:175-191`); absent value prints `NotPublished` with the reason (`:175-180`) |
| Frost gate and failed-stand risk | partial | partial | no | Gate text and risk percentage on the card (`nursery-card.tsx:192-214`); the override is a bare boolean in the plant form (`action-catalog.ts:1557-1566`) |
| Ready/expiring alerts with next enabling action | partial | partial | no | Engine alerts list severity, message and "next step <tool>" (`nursery-card.tsx:272-294`); the tool name is shown raw and there is no open-it button |
| Batch picker from the tray list | no | no | no | `batchId` aliases only to processing batches and lines (`entity-options.ts:482`); a nursery batch record projects as `transplantBatchId`, so the plant form can offer a processing lot or a free-text id (`action-catalog.ts:2105-2110`) |
| Plant-out preview: batch, field, resources, capped bonus, forecast band | partial | partial | partial | Generic dry-run preview and receipt (`action-dialog.tsx:457-506`, `883-981`); no transplant-specific deal block, and the confirm label is "Do it" (`:432`) |
| Field stand card with replant action | partial | partial | no | Engine verdict, emergence against target and establishment credit (`field-stand-card.tsx:510-569`); "Replant this field" opens the generic `plant` action, not a transplant or replant order (`:595-611`) |
| Discard an expired batch | no | no | no | Expired batches stay in the list with a "Window closed" chip (`nursery-card.tsx:126`); no engine tool is surfaced for disposal |
| Two-cycle economics / Season tab | no | no | no | Nothing in `nursery-card.tsx`; no plug cost, labour or sale-net comparison anywhere in `src/_astro` |
| Suggestion cards for the bench | no | no | no | `suggestions.ts` has no transplant rule (only apiary care at `:280-300`) |
| Glossary for plug, cell, establishment, stand | partial | partial | partial | Establishment, hardening off and plug are defined (`glossary.ts:80-100`); stand is a crop term but "cell" and the transplant window are not explained in the dialog |
| AI view of batches, calls and rejected codes | n/a | n/a | partial | The Decision trace groups calls by domain with rejected codes explained (`decision-trace-panel.tsx:163-238`), but no nursery grouping or batch delta |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The tray is not an entity the player can navigate: there is no Bench screen, tab set or map tile, so the batch list is a card appended below two long desks (`field-desk.tsx:1452`, `crop-desk.tsx:2050`).
- The plant-out form's `batchId` is not a picker over `desks.transplants.batches`; the tray list is invisible to `buildEntityOptions` (`entity-options.ts:171-487`), which is the exact "ids are never typed by hand" failure the prompt names.
- No batch is ever discarded, and the card shows no expense or recovery for an expired tray, so the window closing is a dead end.
- The frost override is a checkbox with no capped failed-stand risk, no establishment estimate for the override night and no explicit "the tray is preserved" promise beside it.
- The establishment gauge is an estimate but is not repeated as a settled credit at the moment of planting; the receipt shows money lines only (`action-dialog.tsx:902-934`).
- The stand reconciliation exists (`nursery-card.tsx:321-345`) but the replant verb next to it is the direct-seed `plant` action (`field-stand-card.tsx:600-603`), which can quietly switch the player out of the plug model.
- No Season tab: plug cost per cell, labour hours, lost batches and sale net are never compared, and there is no explicit "not enough settled data" row.
- The alerts print `raise_transplants` / `plant_transplants`-style tool names as "next step" (`nursery-card.tsx:288-290`), which leaks the tool vocabulary onto a player surface.
- No suggestion card points at a ready or expiring batch, so the bench is only noticed if the player opens the Fields or Crops desk.
- The empty state teaches raising, but the raise form's crop list is every crop (`context.crops`), not the six supported transplant crops (`src/farmbench/engine/transplants.ts:19-68`), and the field picker is every field rather than nursery or greenhouse fields.

## Proposed UX

- **Nursery tile and Bench:** a farmstead tile beside the Apiary tile opens a `Nursery` desk with Tray, Ready, Windows and Season tabs; the tile's face carries "3 trays · 1 ready · 2 days to the next window", so the bench is visible without opening it.
- **Tray tab:** one batch card per tray - crop icon, `T-14` handle, plugs "72 of 200 cells", health, ready and expiry dates, the assigned field or "unassigned", and a status chip with icon plus word (growing, ready, expiring, expired, planted). A tray has a cap field so "72 of 200" is true rather than a global ceiling.
- **Ready tab:** only ready batches, sorted by expiry, each with a primary "Plant T-14…" button and a secondary "Hold" that explains why a night is being skipped.
- **Plant-out dialog:** batch picker from the tray list (crop + ready date, never a typed id), field picker limited to plantable fields, default date today with the window band beside it, and one deal block - batch, field, work-order machine and crew, capped establishment bonus, tonight's low and band, frost gate with failed-stand risk. The confirm button reads "Plant T-14 into F-003".
- **Receipt stage:** batch consumed, work order queued (with expected run day), establishment bonus posted, new stand target, and "Raise another tray" plus a journal link - not only the money lines.
- **Windows tab:** a strip of the batch window against the forecast, with warm nights ranked and the cost of waiting (cells tied up, expiry) named.
- **Season tab:** two cycles side by side - plug cost, labour hours, lost batches and sale net - with a "not enough settled data" row whenever the engine cannot support a comparison.
- **Expired tray:** stays visible with "Window closed 2 days ago" plus a "Discard tray" action and the sunk cost, so the loss is acknowledged rather than hidden.
- **Empty state:** "No trays yet. Raise your first batch and the ready date will appear here." with the raise button and the six supported crops only.

## Data and server needs

- Feed `batchId` options in `buildEntityOptions` from `desks.transplants.batches` (`entity-options.ts:171`), labelling each `T-14 · pumpkin · ready day 148`.
- Add a `discard_transplants` (or reuse an existing disposal) tool with its code and ledger line; today the engine has no discard path in `src/farmbench/engine/transplants.ts`.
- Publish a per-batch cell cap and the batch's sown date if the engine ever stores it; otherwise the card prints "sown date not tracked".
- Surface the raise cost preview (`costPerCellCents × cells`) and the supported crop list from the catalog in the raise form (`transplants.ts:19-68`).
- Project the transplant establishment credit into the planting receipt details so the receipt can name it, not only the field card.
- Keep `desks.transplants` typed (`protocol.ts:2184-2239`); no new hidden fields are needed for the card as it stands.
- Prefer engine-published `enablingTool` labels resolved to action labels, never raw tool names, in the alert list.

## Accessibility

- Keyboard path: map -> Nursery tile -> tabs (arrow/Home/End) -> tray card -> plant dialog -> Review -> receipt, with focus trapped in the dialog (`action-dialog.tsx:137`) and restored to the tray card.
- Status chips carry icon plus word; the current "Window closed" destructive badge already has a word (`nursery-card.tsx:126`) but the ready chip must not be colour-only either.
- Units everywhere with tabular figures: "72 of 200 cells", "ready in 3 days", "expires in 2 days", "$/tray", "plants/acre"; `MetricGauge` already prints its numeric value (`nursery-card.tsx:181-190`).
- The weather band needs a text summary and a table toggle; the strip currently prints a compact range (`weather-strip.tsx:50-53`).
- Reduced motion removes tray fill and field transitions; counts stay final.
- 360 px: tray cards and the plant dialog stack in one column, with raise, plant and discard as 44 px targets.
- 8th-grade copy; "cell", "plug", "establishment bonus", "stand" and "hardening off" are explained on first use.

## Player mental model and learnability

- **Prerequisites:** a plug is a young plant, a tray has finite cells, a plant has a planting window, and cold nights after hand-off reduce survival.
- **Likely misconception:** "an empty tray just means the planter will use seed instead." The plant dialog must name the batch and the work order, and the field card must show the establishment credit, so the hand-off is visible.
- **First success:** raising a tray and watching the ready chip appear, then planting it into a field and seeing the stand credit.
- **Teaching order:** raise -> wait -> read the window -> plant out -> read the forecast -> replant a thin stand -> compare two cycles.
- **Safe practice:** practice mode with a forgiving field; an expired tray is preserved, and the planting preview can be cancelled before confirm.

## Usability risks

- **The hand-off looks like direct seeding** - prevention: the confirm names the batch and the work order and the receipt repeats the batch id; recovery: the journal records "TRANS-0-3 consumed into F-003".
- **A batch expires unnoticed** - prevention: an expiry countdown on the tray and a suggestion card at two days out; recovery: the expired tray stays with a discard action and its sunk cost.
- **The frost override is a reflex click** - prevention: the override row repeats failed-stand risk and the establishment estimate for the night; recovery: the receipt states the override and the resulting stand.
- **Trust risk: the establishment estimate is read as the settled bonus** - prevention: the gauge is labelled estimate and the receipt shows the posted credit; recovery: the field card's establishment credit line reconciles the two (`field-stand-card.tsx:541-569`).
- **A disabled Plant button with no reason** - prevention: it reads "not ready - 3 days" or "window closed - discard"; recovery: the tray card keeps the reason after the dialog closes.
- **An unavailable value shown as zero** - prevention: `NotPublished` rows for the counterfactual, hardening and settled population (`nursery-card.tsx:309-320`); recovery: the journal says which value was unavailable and what to do next.

## Emotional experience and pacing

- **Before:** tender responsibility for a bench of living starts.
- **During:** timing tension as readiness and the weather window converge, with the warm-night comparison doing the teaching.
- **After:** satisfaction at an even stand; acceptance, not confusion, when a window is missed.
- **Peak and ending:** a field established from the player's own tray is the peak; the two-cycle comparison is the ending. Remove blame ambiguity - every lost tray or thin stand needs a named cause.

## Juice and feedback moments

- **Batch turns ready** (level 2): the tray chip flips to Ready with a single green fill and a soft chime; reduced motion: chip and count only; sound: opt-in chime.
- **Plant-out settles** (level 2): the tray empties and the field card's stand credit settles to its posted value; reduced motion: final counts; sound: opt-in soil press.
- **Frost window closes** (level 1): a calm amber card with the night, the cause and the next action; reduced motion: static card; sound: one low note, opt-in.
- **Two-cycle comparison** (level 3): the two cycles settle side by side with the difference highlighted; reduced motion: final table; sound: none.

## Open questions

- Should a tray hold one crop or a mix of varieties, and which teaches the batch model better?
- How much weather uncertainty between "ready" and "planted" is fair before the choice feels like a gamble?
- Is the tray or the field card the better place to teach the establishment bonus?
- Should an expired tray auto-discard at season end, or always wait for the player?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every tray shows a unique handle, cell count against a cap, a ready date and an expiry.
- [ ] Plant-out consumes exactly one batch into a planting work order and never silently plants direct seed.
- [ ] The batch field is a picker from the tray list; no batch id is ever typed.
- [ ] A frost override names the failed-stand risk before it is confirmed.
- [ ] A missed window leaves the tray and the field intact with a recovery action.
- [ ] The establishment bonus shown in the receipt is the settled, capped credit, distinct from the estimate.
- [ ] The two-cycle comparison separates plug cost, labour and lost batches from sale net, or says "not enough settled data".
- [ ] No raw tool name, JSON or internal id on the Bench or the plant-out dialog.
- [ ] 360 px has no horizontal overflow with the Bench and dialog open, and axe is serious/critical clean.
- [ ] A test names the behaviour: a ready batch is consumed exactly once and an empty tray never falls back to direct seed.

## Core dependencies (out of scope)

- Batch caps, expiry, establishment bonus and the night-cold factor are engine rules (`src/farmbench/engine/transplants.ts`); the UI displays their results.
- Work-order resource binding and scheduling are engine systems.
- Crop and plug prices are catalog truth.
- Batch health is the only pre-hand-off readout the engine publishes today; the UI shows "not tracked" rather than a gauge for anything else.
