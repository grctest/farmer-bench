# Grain dry-down and moisture farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/31-drydown-moisture-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current tree already publishes most of the *data* this fantasy needs: a storage status board with per-structure capacity and a risky-lot table showing moisture, days held with a limit, wet-holding hours and worded risk (`src/_astro/src/components/game/storage-desk.tsx:637-665`, `src/_astro/src/components/game/storage-desk.tsx:811-881`), a lot passport with moisture, grade, holding temperature, wet clock, mycotoxin index and silo-heating flag (`src/_astro/src/game/lot-quality.ts:378-443`), moisture gates per crop (`src/_astro/src/game/sale-estimate.ts:146-179`), an itemized sale estimate with moisture, projected moisture, dockage and a moisture discount (`src/_astro/src/game/sale-estimate.ts:36-144`), and a `dry_batch` action (`src/_astro/src/game/action-catalog.ts:838-840`). What is missing is the *game*: no Grain desk, no dryer batch queue with capacity/accepted/overflow/fuel/heat damage, no aeration entry or safe-to-aerate verdict, no field dry-down card, and no season reconciliation of what wet handling cost. The player can read that grain is wet; they cannot yet plan a batch against real readings.

## What the prompt asks for

- A Grain desk with Field, Lots, Dryer, Aeration, Risk and Sell tabs plus a grain header, weather strip and suggestion cards.
- Field harvest moisture, dry-down rate, days to target, soybean shatter risk and a forecast band distinguished from lot moisture and equilibrium moisture.
- A dryer with batch queue, capacity, accepted versus overflow bushels, target moisture, fuel gauge, cost range and heat-damage warning; an estimate before the batch.
- Aeration that names the outside humidity actually used (or an honest "unavailable"), equilibrium moisture, fan cost per hour and a safe/not-safe verdict.
- A risk panel: mycotoxin index, silo heating, wet-holding clock, bin prep and mixing.
- A sale ticket separating gross bushels, moisture shrink, drying charge, grade, mycotoxin, lien, delivery and net; paid versus gross never conflated.
- A season view reconciling fuel, shrink, dockage, spoilage and sales.
- Warnings before loss: wet clock, rising mycotoxin, heating, dryer overflow, above safe storage, elevator rejection; Night shrink posted once with a cause.
- In-dialog receipts for a dry batch and a sale, ending with a repeat action; every deal (capacity, overflow, fuel, cost, shrink, verdict) visible before commitment.
- Pickers with inline moisture/occupancy; bounded, unit-labelled, defaulted batch, airflow and hours.
- Full keyboard path, non-colour risk words, tabular units, chart text summaries, reduced motion, 8th-grade glossary copy, 360 px with no overflow and axe-clean dialogs.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic form, a flat fact or a raw slice; **no** = nothing in the dashboard; **n/a** = the mode has no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grain desk with six tabs | no | partial | no | Storage desk is single-panel (`src/_astro/src/components/game/storage-desk.tsx:635-988`); market lots live elsewhere; no tabbed grain workspace. |
| Grain header (moisture, temp risk, wet clock, safe target, dryer status) | partial | partial | no | Structure/dryer-bin badges `src/_astro/src/components/game/storage-desk.tsx:637-642`; no aggregate safe target or dryer status. |
| Field moisture card: dry-down, days to target, shatter | partial | partial | no | Harvest moisture estimate, dry-down days and storage/market/severe gates projected in `src/_astro/src/game/crop-plan.ts:777-924`; no field card. |
| Distinct field / lot / equilibrium moisture | partial | partial | no | Lot moisture and holding RH `src/_astro/src/game/lot-quality.ts:431-489`; projected moisture on sale `src/_astro/src/game/sale-estimate.ts:66-78`; no equilibrium readout. |
| Lot passport: moisture, quantity, grade, badges, days held | yes | yes | no | `storageLotPassport` `src/_astro/src/game/lot-quality.ts:378-443`; risky-lot table `src/_astro/src/components/game/storage-desk.tsx:836-878`. |
| Dryer queue / capacity / accepted vs overflow / fuel / heat warning | no | partial | no | Only `manage_storage` + `dry_batch` `src/_astro/src/game/action-catalog.ts:838-840`, opened as a generic action form. |
| Dryer estimate before the batch | no | partial | no | Generic preview only `src/_astro/src/components/game/action-dialog.tsx:753-784`; no dryer-specific estimate. |
| Aeration: humidity used, equilibrium, fan cost, verdict | no | no | no | No `aerate` action in the client catalog; equilibrium/humidity never published to a surface. |
| Risk panel: mycotoxin, heating, wet clock, prep/mixing | partial | partial | no | Risk words, heating and wet hours `src/_astro/src/components/game/storage-desk.tsx:866-876`; heating suggestion `src/_astro/src/game/suggestions.ts:217-222`; prep/repair verbs `src/_astro/src/components/game/storage-desk.tsx:623-625`. |
| Sale ticket: gross, shrink, drying, grade, net | partial | partial | no | `estimateSale` prints grade, moisture + projected moisture, moisture discount, dockage, bin mixing, one engine-quote haircut and net `src/_astro/src/game/sale-estimate.ts:36-144`; shrink/drying are not separate lines. |
| Moisture gates enforced at sale | yes | yes | no | Per-crop drying/severe gates `src/_astro/src/game/sale-estimate.ts:156-179`; grain gate that blocks above the severe moisture `src/_astro/src/game/sale-estimate.ts:189-295`. |
| In-dialog receipt with repeat | partial | partial | no | Shared receipt stage and `Do another` `src/_astro/src/components/game/action-dialog.tsx:1129`; no dryer-specific repeat. |
| Night shrink posted once with a cause | no | partial | no | Storage-loss and risk flags exist `src/_astro/src/game/lot-quality.ts:454-459`; no dated Night posting with cause. |
| Empty state ("No grain stored yet…") | partial | no | n/a | Structure and record empty lines `src/_astro/src/components/game/storage-desk.tsx:650-653`, `896-899`. |
| Storage season view (fuel/shrink/dockage/spoilage/sales) | no | no | no | Generic season recap `src/_astro/src/components/game/season-recap.tsx`; no storage block. |
| AI moisture view (calls, deltas, rejection codes) | no | no | partial | Decision trace lists calls and rejections by domain `src/_astro/src/components/game/decision-trace-panel.tsx:122-160`. |
| Keyboard / non-colour / units / 360 px / reduced motion | partial | partial | n/a | Native buttons, worded risks and `tabular-nums` `src/_astro/src/components/game/storage-desk.tsx:836-876`; reduced motion `src/_astro/src/styles/global.css:216`. |

## Gaps

- **No Grain desk.** Moisture, risk and selling are split across the Storage desk (`src/_astro/src/components/game/storage-desk.tsx:635-988`) and the market surfaces; the "one grain keeper's screen" fantasy has no home.
- **The dryer is a bare form.** `manage_storage`/`dry_batch` (`src/_astro/src/game/action-catalog.ts:838-840`) opens the generic dialog (`src/_astro/src/components/game/action-dialog.tsx:117-165`); there is no queue, capacity, accepted/overflow, fuel gauge or heat-damage warning, so a partial batch cannot be understood before or after it runs.
- **Aeration is unreachable.** No `aerate` entry exists in the client catalog, so the equilibrium moisture, outside humidity and safe-to-aerate verdict never reach a player surface — the prompt's central "aerate with the weather" loop is absent.
- **Field dry-down is data without a surface.** `crop-plan.ts:777-924` publishes harvest moisture, dry-down per day and storage/market/severe gates, but no card shows days to the ideal band or soybean shatter risk.
- **Wet clock shown without urgency.** The table prints wet hours but no limit (`src/_astro/src/components/game/storage-desk.tsx:873-875`); a limit is only reachable after selecting a record.
- **Moisture is a warning against a hard-coded band.** `storageLotPassport` flags wet above 15% for all non-produce lots (`src/_astro/src/game/lot-quality.ts:431-443`) while per-crop gates exist separately (`src/_astro/src/game/sale-estimate.ts:156-179`) — two truths for one number.
- **Shrink and drying are hidden inside "Haircut (engine quote)".** `estimateSale` collapses them into one line (`src/_astro/src/game/sale-estimate.ts:106-114`), so gross-paid and paid-bushels cannot be read off the ticket as the prompt requires.
- **IDs on a player surface.** Lot and record ids render in `font-mono` (`src/_astro/src/components/game/storage-desk.tsx:848`, `916`), contrary to the "ids only in a disclosure" criterion.
- **No cause-bearing Night posting or storage season block.**

## Proposed UX

Reuse existing building blocks rather than add desks: keep the Storage desk as the structure-centric home, but promote the lot passport and risky-lot table into a **Grain tab row** with Field, Lots, Dryer, Aeration, Risk and Sell as *tabs inside the same shell* (no new desk). Header chips: worst wet clock with its limit, lots above the per-crop safe band, dryer status, outside humidity or "unavailable", cash.

- **Field tab:** one card per field with harvest-moisture estimate, dry-down/day, days to the ideal band, soybean shatter risk and the forecast band, using `crop-plan.ts:777-924`; one "Estimate drying" verb for the selected lot.
- **Lots tab:** the existing passport as the row (`lot-quality.ts:378-443`), with wet clock **and limit**, grade, days held and worded badges; prep/protect/repair stay one tap away.
- **Dryer tab:** a batch form seeded from the lot, batch size bounded by capacity and defaulted to what fits, target shown as engine-owned (never an invented editable control). Preview shows accepted vs overflow bushels, fuel, cost range, expected shrink marked *estimate* and heat-damage warning. Ends on a receipt in the same dialog: accepted/overflow, moisture before → after, fuel, cost, grade change, "Dry the next batch".
- **Aeration tab:** lot, outside humidity actually used or "humidity unavailable — cannot advise", equilibrium moisture, fan cost/hour, safe/not-safe verdict, bounded hours; receipt records what ran. Never offer a field the engine does not accept.
- **Risk tab:** mycotoxin index, heating, wet clock with limit, prep/mixing, each with cause and one action — reusing the existing suggestion card (`suggestions.ts:217-222`).
- **Sell tab:** keep the existing sale estimate and grain moisture gates (`sale-estimate.ts:36-144`, `156-179`), but split shrink and drying charges into their own rows and add a paid-vs-gross bushel line.
- **Season view:** a storage block (fuel, shrink, dockage, spoilage, sales) appended to the existing recap.
- **Mode fit:** Guided Farm gets the tab row and receipts at juice 2; Manual gets the same numbers in the existing action form at level 1; the AI cockpit keeps a trace row (`decision-trace-panel.tsx:122-160`) with lot moisture, risk delta and rejection code at level 0.

## Data and server needs

- Project dryer capacity, target moisture, fuel use, accepted/overflow bushels, heat damage and grade change from the `dry_batch` settlement so the preview is typed, not guessed.
- Expose an aeration action and publish equilibrium moisture, the humidity source and fan cost/hour; where the engine does not publish humidity, send an explicit unavailable state.
- Publish wet-holding limit on every lot row, not only on selection; align the safe-band flag with the per-crop `dryingGatePct`/`severeMoisturePct`.
- Split shrink and drying charge lines and add a dated Night shrink/spoilage posting with a cause.
- Add a storage season block to the recap. `redactSeeds` (`src/_elysia/app/src/sessions/observation.ts:269`) already keeps seeds off the wire; moisture, grade and price survive redaction.

## Accessibility

Keyboard path: farm map → Storage/Grain tab → lot → dialog → confirm, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:166`). Wet, heating, dried, safe and rejected carry a word plus icon, never colour alone (the risk column already does this at `storage-desk.tsx:866-876`). Units always with tabular figures: bu, %, °C, $/bu, gal, kWh. Moisture/equilibrium charts get a text summary and table toggle. Reduced motion removes gauge and count-up animation while final numbers remain (`src/_astro/src/styles/global.css:216`; juice policy `src/_astro/src/game/juice.ts:11-34`). At 360 px tabs scroll as one row, the dryer card stacks fuel under bushels, inputs keep 44 px targets and no table forces overflow. Axe-clean with a dryer dialog open; the gauge's number is text and controls are named by crop, moisture and quantity.

## Player mental model and learnability

- **Prerequisites:** wet grain spoils; drying removes water and weight; equilibrium depends on humidity; a bin can heat.
- **Likely misconception:** "Drying is free weight loss, and drier is always better." The ticket shows shrink and fuel together and the target is safe storage, not zero.
- **First success:** drying one batch to a safe target and watching the lot settle.
- **Teaching order:** read moisture → time the cut → dry → aerate → manage risk → sell.
- **Safe practice:** practice mode; the estimate precedes the batch; every sale is previewed before confirm.

## Usability risks

- **The dryer is assumed to take everything** - prevention: capacity and overflow in the preview; recovery: partial-batch receipt.
- **The wet clock is read as a number without urgency** - prevention: show limit and a warning card before risk rises; recovery: dry or sell from the card.
- **Aeration is run without knowing humidity** - prevention: show the humidity source or an honest unavailable state; recovery: "cannot advise" with the next reading.
- **Trust risk: gross bushels read as paid bushels** - prevention: ticket shows gross, shrink, drying and net; recovery: the receipt keeps the same lines.
- **A missing humidity reads as dry air** - prevention: "humidity unavailable — cannot advise", never a verdict; recovery: manual-check prompt.
- **Disabled target field with no reason** - prevention: mark it engine-owned with "the dryer sets this target" under it; recovery: link to the dryer card.

## Emotional experience and pacing

- **Before:** alertness at the scale — the grain is in hand but not safe.
- **During:** the rhythm of cut, dry and aerate, with weather as a partner.
- **After:** satisfaction when a lot is sound; resolve when one spoils.
- **Peak and ending:** the first safely stored lot is the peak; the season reconciliation is the ending. Remove mystery shrink.

## Juice and feedback moments

- **Batch dried** (level 2): moisture gauge falls to target, bushels settle; reduced motion: final numbers; sound: dryer hum, opt-in.
- **Aeration runs** (level 1): equilibrium marker moves toward outside humidity; reduced motion: static marker; sound: none.
- **Risk alert** (level 2): calm amber card with lot, cause and action; reduced motion: static card; sound: one low note, opt-in.
- **Lot sealed safe** (level 3): passport stamps "safe to store"; reduced motion: final stamp; sound: warm chime, opt-in.

## Open questions

- Should moisture be one number or a range from the field estimate, given both `crop-plan.ts` and `lot-quality.ts` publish a moisture value?
- Is the dryer or the bin the better place to first teach shrink, when the current ticket collapses shrink into a haircut?
- How much of the equilibrium model should a student ever see before it becomes a chart lesson?

## Acceptance criteria

- [ ] A student completes the core task without reading JSON or a tool name.
- [ ] Expensive actions have a preview and confirmation; the result is in the journal/inbox.
- [ ] Field, lot, equilibrium moisture and safe target are distinct, unit-labelled numbers.
- [ ] Dryer preview shows capacity, accepted/overflow, fuel and cost before the batch.
- [ ] A partial batch is reported as partial, never full success.
- [ ] Wet clocks show a limit and warn before loss; Night shrink posts once with a cause.
- [ ] Aeration shows the humidity used or "cannot advise"; no field the engine rejects is offered.
- [ ] The sale ticket separates gross, shrink, drying, grade and net; all outlets use the same gates.
- [ ] No raw lot/bin/tool id appears on the grain surface; ids live only in a disclosure.
- [ ] Batch, airflow, hours and target are bounded, unit-labelled and defaulted.
- [ ] Dryer and aeration dialogs show current state and end on an in-dialog receipt with a repeat.
- [ ] The grain surface is axe-clean, has no 360 px overflow, and Escape returns focus.
- [ ] A test names it: aeration with no humidity reading renders "cannot advise", never a safe verdict.

## Core dependencies (out of scope)

- Dry-down, equilibrium moisture, moisture-coupled loss, shatter, mycotoxin and silo heating are engine models; the UI displays their outputs.
- Dryer capacity, fuel use, heat damage and safe-storage thresholds are engine authority.
- Elevator shrink and drying charges are engine/catalog truth; the UI cannot split a haircut the engine does not split.
- Aeration humidity resolution and dryer target controls need engine support; unsupported fields must not be offered.
