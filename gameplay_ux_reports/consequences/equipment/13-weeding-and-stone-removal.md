# Weeding and stone removal - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/13-weeding-and-stone-removal.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The three implements are real, curated actions — `stone-pick`, a mechanical weed pass and a row-hoe pass, each with machine and operator pickers (`action-catalog.ts:180-222`) — and the field card can show compaction, a hidden seedbank band and a bruise-risk figure (`crop-plan.ts:151-159,334`; `field-ops-plan.ts:47-75`). But there is no field-ground card combining stone load, weed stage, moisture and compaction, no go/wait verdict before a pass, no calibration interval when the engine withholds it (`equipment-desk.tsx:1742`), and no multi-season seedbank projection on a player surface beyond an advisory (`pest-desk.tsx:1298-1299`). The notable new finding is that the passes exist while their timing consequence does not — a student can run a wet pass without ever seeing the compaction it will leave.

## What the prompt asks for

- Baseline: stone picker, mechanical weeder and row hoe condition, hours, service, depth calibration and 75 hp tractor; field stone load, weed seedbank and stage, soil compaction/moisture and crop stage.
- Limits: 75 hp tractor for all three; 2.4 m at 3 ac/h for the picker, 6.1 m for the others; T1 mount and acquisition cost.
- First effect: a skipped pass raises weed stage, a wet pass adds compaction, stone load rises on the field card, a tine breaks.
- Compound: weed seed return, bruise dockage, compaction, wear, breakdown hazard and missed-window debt.
- Spread: stones into the harvester, weeds into adjacent fields, compaction into the next crop, a broken implement consuming the shared tractor and crew.
- Persistence: stone load, seedbank, resistance, compaction, wear and debt after the year boundary.
- First-warning surfaces: weed stage rising, stone load high, wet/frozen soil, calibration overdue, tine strike — cause, ids, deadline, action.
- Recovery at a real cost: calibrate, re-pass, treatment charge, repair with parts, hire or replace.
- Buyer parity: downgraded crop discounted at every outlet; a damaged implement sells for less.
- Deal before commitment: acres, expected stone removed, expected weed control, compaction risk, fuel, round cost and cash before → after; unknown values "not published", never 0.
- An in-dialog receipt with settled seedbank, stone load, compaction and implement wear, and a 360 px pass dialog that is axe clean with stage and load readable without band shading.

## Current UX support

Legend: yes = named surface; partial = generic value/action; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Implement tiles: condition, hours, service, depth chip, tractor pairing | partial | partial | no | Condition gauges and parts `src/_astro/src/components/game/equipment-desk.tsx:326-333,1837-1839`; dossier `:1429-1433` |
| Curated stone-pick / weed / row-hoe actions | yes | yes | no | `src/_astro/src/game/action-catalog.ts:180-222` with `stone_pick`/`weed` fixed args |
| Calibration board with overdue stamps | partial | partial | no | `calibrationBoard` `equipment-desk.tsx:636-639,1658-1742`; honest note when interval unpublished `:1742` |
| Field ground card: stone load band, weed stage, compaction, moisture | partial | partial | no | Compaction chip `src/_astro/src/game/crop-plan.ts:151-159`; seedband hidden `:334`; moisture from water desk |
| Bruise risk from stone load | partial | partial | no | `bruiseRiskPct`/`afterPick` `src/_astro/src/game/field-ops-plan.ts:14-16,47-75`; shown on pass planner `src/_astro/src/components/game/field-pass-planner.tsx:100-102` |
| Seedbank with multi-season projection | partial | partial | no | Stage band only `crop-plan.ts:334`; advisory projection `src/_astro/src/game/pest-plan.ts:1499,1522`, `src/_astro/src/components/game/pest-desk.tsx:1298-1299` |
| Resistance history from repeated passes | yes | partial | no | `resistancePrograms` and advice `src/_astro/src/game/pest-plan.ts:230-411` |
| Go/wait verdict with stage, moisture and compaction risk | no | partial | no | No pass planner verdict for these operations; `field-pass-planner.tsx` covers water/forage facts only |
| Repair shop: quote, downtime and blocked passes | partial | partial | no | Parts/condition in equipment desk `equipment-desk.tsx:1837-1839`; no downtime quote on a repair dialog |
| Treatment charge action | no | partial | no | Curated spray actions exist but no weed-treatment charge row |
| Year-boundary persistence of stone/seedbank/compaction | partial | partial | no | Record field cap 14 `src/_elysia/app/src/sessions/records.ts:167,221`; seedbank honesty note `src/_elysia/app/src/sessions/observation.ts:256` |
| Sale discount traceable to stone bruise | partial | partial | no | Engine docks bruise `src/farmbench/engine/market-sale-paths.ts:434-443`; generic gate `src/_astro/src/game/sale-estimate.ts:189` |
| Settled receipt with wear and cost lines | partial | yes | no | Generic receipt `src/_astro/src/components/game/action-dialog.tsx:984-1007`; no wear line |
| Estimates labelled and "not published" for unknowns | partial | partial | no | Calibration note `equipment-desk.tsx:1742`; advisor estimate labels `pest-desk.tsx:1298` |

## Gaps

- No field-ground card. Stone load, weed stage, soil moisture, compaction and crop stage are read from several places (`crop-plan.ts:151-159,334`; `field-ops-plan.ts:47-75`) but never composed into one card with a go/wait verdict.
- The passes are timing-blind: `stone-pick`, `weed-weeder` and `weed-hoe` are fixed-arg work orders (`action-catalog.ts:180-222`) with machine/operator inputs only; no stage, moisture or depth control, so a wet pass cannot be warned about before commit.
- Bruise risk is shown on the field-pass planner (`field-pass-planner.tsx:100-102`) but not on the harvest dialog's grade estimate, so "stones will reach harvest" is not legible at the harvest decision.
- The seedbank is deliberately hidden (`crop-plan.ts:334`, `pest-plan.ts:1522`) and the only visible projection is a one-season advisory (`pest-desk.tsx:1298-1299`). The prompt's multi-season seedbank pay-down has no player surface.
- Calibration is honest but incomplete: the board shows stamps and a calibrate action (`equipment-desk.tsx:1658-1742`) but says "the engine calibration interval is not published for this kind, so no due date or consequence is shown" (`:1742`).
- Repair has no quote/downtime dialog: parts and condition appear as dossier facts (`equipment-desk.tsx:1837-1839`), but no cost/parts/blocked-pass deal is projected.
- There is no treatment-charge verb alongside the mechanical passes, so "treat weeds" is not a priced choice.
- A missing tractor or underpowered pairing is not written in text beside the row; the work order simply requires `machine_id` (`action-catalog.ts:188,211,222`), and availability reasons are generic in the action ribbon.
- A disabled machine states no reason in text, and `saleFamily` routes by unit (`grain-sale-wizard.tsx:21-40`), so a damaged implement lot could be mislabelled at auction.

## Proposed UX

- **Entry:** Equipment desk implement tiles plus Field desk ground card; reuse the curated actions (`action-catalog.ts:180-222`) and the calibration board (`equipment-desk.tsx:1658`) rather than a new desk.
- **Field ground card:** stone load with band, weed seedbank and stage, compaction %, moisture and crop stage, each icon plus text. Keep the raw seedbank hidden as the engine intends (`pest-plan.ts:1522`); show the advisory band and its pay-down horizon.
- **Pass planner:** stage, moisture, expected control, compaction risk, fuel and a plain go/wait verdict; depth bounded in cm defaulted to the calibrated setting, acres defaulted to the full field. The tractor picker refuses an underpowered pairing in text, not a greyed row.
- **Deal before commitment:** acres, expected stone removed, expected weed control, compaction risk, fuel, round cost and cash before → after in one block; "not published" for any field the engine withholds (`equipment-desk.tsx:1742` pattern).
- **Receipt:** settled seedbank, stone load, compaction, wear and cost lines with "Do another" (`action-dialog.tsx:1043,1129`).
- **Repair shop:** quote, parts, downtime and the passes it blocks, with the reason in text when parts are short.
- **Weed alert card:** species, stage, seed-return projection and the tools that would control it, sourced from the advisory (`pest-desk.tsx:1183-1195`).
- **Plan queue:** stage stone pick → weed → row hoe → scout with each verdict visible before it runs (`plan-tray.tsx`).
- **Empty state:** "No field-care implements yet. Buy a mechanical weeder and a 75 hp tractor from the Shop."

## Data and server needs

- Publish a field-ground view combining stone load, weed stage/band, compaction and moisture; compaction exists (`crop-plan.ts:151`) but the combined card does not.
- Publish the engine's seed-return horizon and resistance factor on the field observation so the multi-season consequence is visible without reconstructing the raw seedbank (`observation.ts:256`).
- Publish a go/wait verdict with expected control, stone removed, compaction risk and fuel for each pass.
- Publish repair quotes (cost, parts, downtime, blocked passes) and a treatment charge.
- Publish calibration intervals when known; keep the honest "not published" note when not (`equipment-desk.tsx:1742`).
- Redaction/privacy: contractor rates and dealer prices are counterparty terms; only the player's own quotes are shown.

## Accessibility

- Keyboard path: field card → planner → pass → confirm; depth steppers and Confirm are 44 px targets.
- Seedbank, stone, compaction and stage are icon plus text with numbers ("stage 3 — seeding", "stones high — 2.1 t/ha"), so band shading is never the only signal.
- Seeds/m², kg stones/ha, % compaction, acres and $ use tabular figures with units.
- At 360 px the field ground card and pass planner have no horizontal overflow; axe is serious/critical clean in the pass dialog.
- Reduced motion settles field strips instantly with no shaking on a strike (`global.css:216`); sound is opt-in (`ui-state.ts:85`).

## Player mental model and learnability

- **Prerequisites:** weeds multiply if they seed; stones damage machines and crops; wet soil compacts; a pass must be timed to the crop.
- **Likely misconception:** "one pass solves weeds." The card must show the seedbank as a bank that pays out over years, so one pass is a deposit, not a cure.
- **First success:** a timely weed pass that visibly lowers the stage and the seed return.
- **Teaching order:** stage and timing → depth and calibration → stones → compaction → seedbank over seasons → resistance.
- **Safe practice:** practice mode; passes are previewed, treatment and repair are quoted.

## Usability risks

- **A pass is run at the wrong stage** - prevention: the planner shows stage and a go/wait verdict; recovery: crop injury is shown on the field card.
- **The seedbank is mistaken for visible weeds** - prevention: separate current weeds from the seedbank and projected return; recovery: the advisory shows when it pays down.
- **A wet pass is completed as if dry** - prevention: moisture and compaction risk are shown before commit; recovery: compaction stays on the field and the next dry pass is offered.
- **Stone damage surprises at harvest** - prevention: the stone band appears on the field from day one; recovery: the harvester dockage names it.
- **The pass is blocked by a missing tractor with only a greyed row** - prevention: write the reason in text ("no 75 hp tractor free — 2 busy") beside the list; recovery: keep field and implement selected.

## Emotional experience and pacing

- **Before:** a practical, grounded mood — a field, a tool, a decision.
- **During:** the steady rhythm of a good pass; a wince at a strike or wrong stage.
- **After:** quiet satisfaction at a cleaner field, or a lesson learned from a seeded weed.
- **Peak and ending:** the peak is a clean, timely pass on dry ground; the ending is next season's seedbank. Remove tedium — the pass is one clear decision, not a spreadsheet.

## Juice and feedback moments

- **Weed pass completes** (level 2): the stage chip drops and the field strip clears to the settled seed return; reduced motion: final strip; sound: a soft tine rustle, opt-in (`ui-state.ts:85`).
- **Stone load cleared** (level 2): the band falls and the harvest-risk chip dims; reduced motion: final band; sound: a clatter into the hopper, opt-in.
- **Crop injury** (level 2): the field card holds an amber note with the stage that caused it; reduced motion: static note; sound: none. Intensity policy `src/_astro/src/game/juice.ts:11`.

## Open questions

- Should seedbank be a number, a band, or a species list, given the raw value is deliberately withheld today?
- How many seasons should the player see before weed pressure feels real?
- Is row-hoe crop injury too punishing for a first pass, or the right lesson, and where would the warning live on a 360 px planner?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON, a tool name or an id.
- [ ] Every expensive or irreversible action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The field card shows stone load and seedbank before the first pass.
- [ ] Wrong-stage and wet-ground passes show their consequences before commit.
- [ ] Seed return from a seeded weed persists into the next season.
- [ ] A stone load is traceable to harvest bruise dockage.
- [ ] Implement wear, repair and crop sales reconcile once in the ledger.
- [ ] Depth and acres are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The pass dialog shows the deal before Confirm and ends in a receipt with "Do another".
- [ ] The pass dialog is 360 px overflow-free and axe serious/critical clean, and stage/stone load read without band shading.

## Core dependencies (out of scope)

- Seedbank advance, weed stage, stone damage, bruise dockage, compaction and crop injury are engine models (`src/farmbench/engine/market-sale-paths.ts:434-443`); the UI only displays them.
- Calibration stamps, implement condition and settlement are engine/catalog truth (`equipment-desk.tsx:1742`).
- Any value the engine does not publish keeps an honest unavailable state rather than a UI estimate.
