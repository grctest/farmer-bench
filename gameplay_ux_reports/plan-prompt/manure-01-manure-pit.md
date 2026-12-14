# Manure pit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-01-manure-pit.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. A Manure desk, a guided spread wizard and the engine's pit record all exist, but no pit card, fill gauge, days-to-full, overflow fine or mass balance reaches the player, and the desk's own filters cannot even find a facility record.

## What the prompt asks for

- Daily accumulation made visible: kg in, percent full, days until full, and the overflow fine at stake.
- Haul, compost and spread that move real mass from barn to field with nothing minted.
- The compost ritual taught: three turns, sixty days of cure, roughly half the mass finished.
- Spreading gated by real setbacks (30 m from water and wells, 90 m from houses) plus the winter ban.
- Compliance as a winnable calendar: MMP over 500 AU, filing fee, annual fee, dated penalties, next action.
- A recoverable pit: a missed haul is a cost and a warning, not a dead end.
- Pit card, hub tabs (Storage / Compost / Land return / Compliance), spread dialog, compost card, compliance card and field nutrient card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Register a pit with capacity and condition | no | partial | partial | generic `manage_manure` form (`src/farmbench/tools/registry/manure-storage.ts:85-97`); no pit card |
| View kg stored, % full, days to full, fine at stake | no | no | partial | `manage_manure action:status` returns `fillFraction`, `daysToFull`, `freeboardKg` (`manure-storage.ts:133-160`); the desk shows none of it |
| Haul mass from pit to field or windrow | no | partial | partial | tool actions `haul/sell` and `pile` exist (`manure-storage.ts:171-253`); only a generic form in the UI |
| Build and turn compost (3 turns, 60 days) | no | partial | partial | constants at `manure-storage.ts:102-105`; the desk's compost line cannot match windrow records (`manure-desk.tsx:279-285`, `manure-plan.ts:126-152`) |
| Apply finished compost | no | partial | partial | `applyFinishedCompost` (`manure-storage.ts:984-1160`); exposed only as a `manage_manure action:apply` form |
| Spread with setback and winter gates before confirm | partial | partial | partial | wizard reads `setbackChecks`/`spreadWindow` (`manure-spread-wizard.tsx:85-87`) but fields lack those distances (`entity-choices.ts:38-81`); warnings do not block (`manure-spread-wizard.tsx:89-92`) |
| File MMP and pay the annual fee | no | partial | partial | `file_report`/`get_mmp_status` tools (`src/farmbench/tools/registry/compliance.ts:490-520`, `783-799`); no compliance card |
| Warnings at 80%, overflow, winter, setback, MMP overdue | no | partial | partial | `manureAlerts` emits them (`manure-storage.ts:1168-1235`); only raw alerts/deadlines lists in the journal (`journal-panel.tsx:119-124`) |
| Mass balance pit ↔ field | no | no | no | `manureReconciliation` and `massLedger` are engine-only (`manure-storage.ts:164-171`, `446-470`) |
| After-action line with kg hauled and kg N credited | no | partial | partial | journal turn receipt lists tool codes (`journal-panel.tsx:158-190`), not nutrient credit |

Legend: `yes` = shipped and legible in that mode; `partial` = data or a control exists but the player cannot see or complete the loop; `no` = nothing in that mode.

## Gaps

- **The pit never appears in the Manure desk.** `MANURE_KIND` tests `record.kind` (`manure-desk.tsx:16-18`), but entity records take their kind from the state key: `manureStorage.facilities[]` becomes kind `facility`, `windrows[]` becomes `windrow`, `hauls[]` becomes `haul` (`src/_elysia/app/src/sessions/records.ts:77-92`, `196-240`). None matches, so the Structures list, its gauge and the days-to-full badge stay empty.
- **The observation readout is thrown away.** `manureReadinessObservation` already computes `fillPct`, `daysToFull`, MMP flags, penalty and enabling tools (`src/farmbench/engine/observe.ts:3078-3100`, `3228-3265`), but `TurnContext` carries only `records` and `desks` (`src/_elysia/app/src/protocol.ts:1191-1219`) and no manure desk slice exists.
- **The overflow fine is invisible until it bites.** The pit's $120 fine is a constant (`manure-storage.ts:89-94`) posted with a `MANURE_OVERFLOW` notice at the Night sweep (`manure-storage.ts:588-620`). Nothing quotes it on a card beforehand.
- **The MMP badge is unreachable.** `mmpStatus` looks for AU-shaped fields (`manure-plan.ts:96-100`), but the plan record holds `initialFeePaid`, `anniversaryMonth`, `filings[]` and similar (`src/farmbench/engine/state/types.ts:103-110`); the AU capacity lives inside filing entries and is not matched either.
- **The compost line is unreachable.** `compostStatus` requires a record kind matching `/compost/i` (`manure-plan.ts:130`); windrows are kind `windrow`.
- **The storage picker in the spread wizard is empty.** `storageGauges` filters on facility-like record kinds (`manure-plan.ts:45-51`); `manure-spread-wizard.tsx:48` therefore offers only `(none)`, and no pit level is drawn down in the preview.
- **Gates are advisory, not gates.** `canNext` requires a field, tonnes, herd and action only (`manure-spread-wizard.tsx:89-92`); the winter/setback warnings render in red under the preview (`manure-spread-wizard.tsx:140-147`) but confirm opens the form anyway.
- **No hub.** One flat desk mixes structures, details, deadlines and quick actions (`manure-desk.tsx:253-467`); there are no Storage / Compost / Land return / Compliance tabs, and no field nutrient card after an application.

## Proposed UX

- **Manure hub card** on the barn or selected housing in Guided Farm: pit gauge with `"7,200 / 9,000 kg · 80% - nearly full"`, `"full in 6 days"` and `"$120 fine if it spills"`, plus a `Haul` primary action. One card per storage kind, never all open at once.
- **Manure hub dialog** with four tabs. Storage: pit cards. Compost: windrow yard. Land return: recent applications and the field nutrient delta. Compliance: MMP card.
- **Pit card:** fill gauge with number and word, freeboard band, capacity, kg stored, days to full (labelled `estimate`), overflow fine, condition, and three verbs: `Haul`, `Spread`, `Build compost`.
- **Spread dialog:** field picker; a gate checklist with one row per setback (`Water / well - 42 m - pass`, `House - 60 m - fail, needs 90 m`), winter status, agronomic rate cap, nutrient preview marked estimate, and cost. Confirm is disabled with the reason until gates pass; a deliberate `Apply anyway` path explains the engine's reduced efficacy and recorded violation (`manure-application.ts:646-703`).
- **Compost card:** turns `1/3`, cure `18/60 days`, estimated finished kg, next step in plain words, and `Turn` enabled only when the seven-day interval has passed (`manure-storage.ts:935-982`).
- **After-action receipt:** "12,000 kg hauled from the pit to Hill Quarter; 3,600 kg N credited. Cost $340." with the mass-balance line that the sum leaves nothing unexplained.
- **Overflow banner:** amber, not a siren, with the posted fine and `Haul now`.
- Primary flow: notice the gauge → open the pit card → choose Haul → pick a field with passing gates → preview mass, nutrients and cost → confirm → watch the gauge drop and the field card rise → read the receipt.

## Data and server needs

- A typed `ManureDeskView` on `TurnContext`: facilities (`id`, `kind`, `label`, `capacityKg`, `levelKg`, `fillPct`, `freeboardKg`, `daysToFull`, `overflowFineCents`, `conditionPct`, `enablingTool`), windrows (`id`, `facilityId`, `turnCount`, `cureDays`, `stage`, `finishedKgEstimate`, `turnDue`), MMP status (the `get_mmp_status` payload), applications by year, and `massLedger`.
- Either expose `manureReadiness` from `observe.ts:3228-3265` directly, or build the slice in `src/_elysia/app/src/sessions/observation.ts` beside the other desk views.
- Stop relying on regex over generic records; project stable kinds (`manureFacility`, `compostWindrow`, `manureApplication`) or read the real state path.
- Publish the overflow fine and the freeboard threshold per facility in the projection.
- Surface `manureAlerts` as first-class alerts with `enablingTool`, not just raw notices.
- Include the last application's nutrient credit and efficacy factor so the after-action receipt can be itemized.

## Accessibility

- Gauges pair colour with a number and a word; `MetricGauge`'s `aria-valuetext` pattern (`game-ui.tsx:76-82`) is the model.
- Setback rings on any map view have text labels and the list view is the primary representation.
- Units are kg and tonnes, always labelled, with the conversion available ("1 t = 1,000 kg" as the wizard already says at `manure-spread-wizard.tsx:245-247`).
- The spread dialog traps focus and returns it to the pit card on close; tabs are arrow-key operable like the settlement tabs (`settlement-desk.tsx:212-230`).
- Reduced motion stops the fill-level pulse and the gauge transition keeps the final number.

## Player mental model and learnability

- **Prerequisites:** the student has livestock, can read a fill gauge, and knows manure is a resource as well as a waste.
- **Likely misconception:** a full pit is only a storage problem. The pit card pairs the fill level with the overflow fine, so the money at stake is read with the level.
- **First success:** haul one load from the pit to a field and watch the pit drop and the field nutrient card rise.
- **Teaching order:** the fill gauge, hauling, compost, spreading gates, then the MMP.
- **Safe practice:** a refused spread leaves the pit and the field unchanged and keeps the dialog open.

## Usability risks

- **Spreading too close to a well or water** - prevention: the dialog lists each setback with pass or fail before confirm; recovery: `Choose another field` keeps the rate and product.
- **Ignoring the winter ban** - prevention: the winter gate sits beside the setback list and disables confirm; recovery: the dialog offers `Store or compost instead`.
- **Trusting the gauge without the days-to-full estimate** - prevention: the card shows kg, percent and days together and labels the estimate; recovery: the 80% alert links to hauling.
- **Losing track of mass between pit and field** - prevention: the after-action line states kg hauled and kg N credited; recovery: the pit card and field card reconcile through the mass ledger.

## Emotional experience and pacing

- **Before:** mild housekeeping pressure as the gauge climbs.
- **During:** a practical rhythm - haul, turn, spread, file.
- **After:** relief at a low gauge and a nutrient-rich field; no shame on a spill, just a cost and a next step.
- **Peak and ending:** applying finished compost is the peak; filing the MMP and seeing the deadline clear is the ending.

## Juice and feedback moments

- **Haul confirm** (level 2): the pit gauge drops while the field nutrient card fills; reduced motion: both values update at once; sound: spreader rumble, opt-in.
- **Compost turn** (level 1): the turn count moves to `1/3` and the cure counter resets its cue; reduced motion: static counters; sound: none.
- **Overflow** (level 2): the gauge overshoots in amber with the fine line, not a siren; reduced motion: static fine text; sound: none.

## Open questions

- Is the 30 m setback readable on the map without a list view, or does the list carry the learning?
- How many turns of compost should be taught in the tutorial before the player is left to the schedule?
- Does a student understand animal units before the MMP card explains it, or does the gauge need its own primer?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can register a pit, haul, compost, spread and file an MMP without reading JSON or a tool name.
- [ ] Fill level, days to full and overflow fine are visible before a spill.
- [ ] Every spread shows all setback gates and the winter gate before confirmation.
- [ ] Hauling reconciles: mass leaving the pit arrives at the field or compost.
- [ ] A missed deadline produces a specific penalty and a next action.
- [ ] Alerts cover overflow, due dates, fines and the next enabling tool.
- [ ] A rejected action never mints cash or nutrients.

## Core dependencies (out of scope)

- Capacity, overflow fine, per-kg pricing, daily manure yield and compost shares are engine constants.
- Setback distances, winter-spread dates and nutrient effects are engine rules; the UI displays them.
- MMP thresholds, fees, penalty percentage and the Night posting are server-side compliance.
- A field-scout read of pit fill and days-to-full is not currently exposed; the UI uses the barn card until it is.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - stable record kinds
  - typed manure/value-added/postharvest slices
  - Manure hub
- **Still open** (this report's own Gaps):
  - **The pit never appears in the Manure desk.** `MANURE_KIND` tests `record.kind` (`manure-desk.tsx:16-18`), but entity records take their kind from the state key: `manureStorage.facilities[]` becomes kind `facility`, `windrows[]` becomes `windrow`, `hauls[]` becomes `haul` (`src/_elysia/app/src/sessions/records.ts:77-92`, `196-240`). None matches, so the Structures list, its gauge and the days-to-full badge stay empty. - still open
  - **The observation readout is thrown away.** `manureReadinessObservation` already computes `fillPct`, `daysToFull`, MMP flags, penalty and enabling tools (`src/farmbench/engine/observe.ts:3078-3100`, `3228-3265`), but `TurnContext` carries only `records` and `desks` (`src/_elysia/app/src/protocol.ts:1191-1219`) and no manure desk slice exists. - _likely addressed - verify_ (wave: "typed manure/value-added/postharvest slices")
  - **The overflow fine is invisible until it bites.** The pit's $120 fine is a constant (`manure-storage.ts:89-94`) posted with a `MANURE_OVERFLOW` notice at the Night sweep (`manure-storage.ts:588-620`). Nothing quotes it on a card beforehand. - still open
  - **The MMP badge is unreachable.** `mmpStatus` looks for AU-shaped fields (`manure-plan.ts:96-100`), but the plan record holds `initialFeePaid`, `anniversaryMonth`, `filings[]` and similar (`src/farmbench/engine/state/types.ts:103-110`); the AU capacity lives inside filing entries and is not matched either. - still open
  - **The compost line is unreachable.** `compostStatus` requires a record kind matching `/compost/i` (`manure-plan.ts:130`); windrows are kind `windrow`. - _likely addressed - verify_ (wave: "stable record kinds")
  - **The storage picker in the spread wizard is empty.** `storageGauges` filters on facility-like record kinds (`manure-plan.ts:45-51`); `manure-spread-wizard.tsx:48` therefore offers only `(none)`, and no pit level is drawn down in the preview. - _likely addressed - verify_ (wave: "stable record kinds")
  - **Gates are advisory, not gates.** `canNext` requires a field, tonnes, herd and action only (`manure-spread-wizard.tsx:89-92`); the winter/setback warnings render in red under the preview (`manure-spread-wizard.tsx:140-147`) but confirm opens the form anyway. - still open
  - **No hub.** One flat desk mixes structures, details, deadlines and quick actions (`manure-desk.tsx:253-467`); there are no Storage / Compost / Land return / Compliance tabs, and no field nutrient card after an application. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
