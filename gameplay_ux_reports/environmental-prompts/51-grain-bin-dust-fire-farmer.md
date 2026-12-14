# Grain bin dust fire - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/51-grain-bin-dust-fire-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk shows lot moisture, temperature, wet-holding and heating flags, and the engine has a real dust-fire index, confined-space gates and a consequence path, but none of those safety numbers or dialogs exist in the dashboard.

## What the prompt asks for

- A bin card with moisture, grain temperature, ambient humidity, dust-fire index against its 60 threshold, mycotoxin index, wet-holding hours and spoilage bushels, all with units and probe timestamps.
- An entry checklist: oxygen, crusted grain, fall harness, standby observer and worker certification as pass, fail or assumed, each with a plain reason.
- Prevention that visibly works: aeration and drying lower the index, and their cost is stated before spending.
- An honest worst case: an entry above the threshold can cost 10% of lot value, 2% of bushels and a smoke_damaged regrade, said before the door opens.
- Confined-space safety taught as a real rule: a denial is a lesson about the bin, not a bug report.
- A clear separation between "the bin is warm" (grain quality) and "the bin is safe to enter" (breathing and fall).
- A denial that names the failed gate, the reason and the enabling action.
- History of entry records, and a night alert when a bin's index climbs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin/lot card with moisture and temperature | partial | partial | partial | Lot passport flags at `storage-desk.tsx:82-141`; hints at 152-250 |
| Dust-fire index with the 60 line | no | partial | partial | `binDustFireRisk` (`bin-entry.ts:162-178`) is returned by the tool, never shown |
| Ambient humidity and probe timestamp | no | partial | partial | RH rides weather days (`observation.ts:1118-1135`) but the Storage desk never reads it; no probe age |
| Mycotoxin index, spoilage bushels | no | partial | partial | Engine context only (`drying.ts` mycotoxin helpers); the desk shows nothing |
| Wet-holding hours against limit | partial | partial | partial | Table at `storage-desk.tsx:383-447`; flag at 195-201 |
| Entry gate checklist | no | partial | partial | `manage_storage` action `enter_bin` (`storage.ts:2374-2376`); gates resolved in `bin-entry.ts:63-128` |
| Worst-case loss preview | no | no | no | Loss is applied after entry (`bin-entry.ts:352-481`); no preview surface |
| Standby observer assignment | no | partial | no | `assign_bin_observer` in `storage.ts:2350-2352`, Manual only |
| Aeration with projected index | no | partial | no | `aerate` action (`storage.ts:2380-2382`); no projection in the client |
| Dryer batch preview | no | partial | no | `dry_batch` (`storage.ts:2377-2379`); the catalog exposes only a generic `Dry grain` action (`action-catalog.ts:582-586`) |
| Denial stays in journal with next step | no | partial | partial | Engine returns reasons (`bin-entry.ts:285-298`); no Guided Farm receipt |
| Entry history, last 40 | no | no | no | `binEntries` capped at 40 (`bin-entry.ts:141-142`), not projected |
| Teaching suggestion for a warm bin | partial | no | no | `bin-heating` suggestion (`suggestions.ts:195-220`) routes to `store-grain`, not aeration (`suggestions.ts:27`) |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- The bin card does not exist: the Storage desk shows a lot passport and a risk table, but no dust-fire gauge, threshold line, mycotoxin, spoilage bushels or probe age (`storage-desk.tsx:82-141,383-447`).
- Ambient humidity is available in the weather projection (`observation.ts:1118-1135`) yet is never paired with a bin, so the humidity factor in `binDustFireRisk` is invisible (`bin-entry.ts:175-177`).
- The `Bin safety` panel and `Enter bin` dialog are absent; `enter_bin` is a Manual action buried inside `manage_storage` (`storage.ts:2374-2376`).
- The five gates (oxygen, crust, harness, observer, certification) are resolved by the engine (`bin-entry.ts:63-128`), but the player only sees a code and reasons after a failed call.
- An assumed oxygen value is never explained; the engine's fresh-air default (`bin-entry.ts:34-38,69-75`) would read as a real measurement if shown raw.
- There is no worst-case preview: the loss threshold, value share and quantity share (`bin-entry.ts:144-152`) are engine constants the player never sees.
- Aeration and drying have no preview, cost, equilibrium target or projected index in the client.
- The `bin-heating` suggestion sends the player to `store-grain` instead of an aeration or inspection action (`suggestions.ts:27,213-217`), which teaches the wrong next step.
- Entry history is invisible even though the engine keeps the last 40 records (`bin-entry.ts:141-142`).
- The structure card shows `heating`, `wet holding` and `sample grade?` badges (`storage-desk.tsx:349-357`), but not the structure dust load that feeds the explosion draw (`infrastructure-assets.ts:2017-2110`).
- Glossary terms cover moisture and mycotoxin (`glossary.ts:85-90,134-140`) but not the dust-fire index or confined-space entry.

## Proposed UX

- **Bin card** for the selected lot, always the same order: crop and bushels; moisture with target; grain temperature with probe age (`probe 2 days old - stale`); ambient temperature and RH; a 0-100 dust-fire gauge with a marked 60 line and a band word (`Low / Watch / High`); mycotoxin index; wet-holding hours against limit; spoilage bushels (estimate-tagged). Every row has a unit and a source line.
- **Two labelled blocks** in the entry dialog: `Grain risk` (the dust-fire index and what it means for fire and spoilage) and `Entry safety` (the five gates). A low index never clears entry on its own.
- **Gate rows** as a list, not dots: `Oxygen - assumed fresh air (no probe reading)`, `Crusted grain - fail (wet-holding limit exceeded)`, `Fall harness - pass (PPE stock)`, `Standby observer - fail (none assigned)`, `Worker certification - not required / pass`. Each fail row carries the enabling action as a button.
- **Worst-case block** in the same dialog: `If you enter now: up to 10% lot value, 2% bushels, grade smoke_damaged` with the current index and threshold.
- **Aeration card**: target moisture, tonight's equilibrium, fan hours, cost and `Projected index 72 -> 51 (estimate)`. The projection is styled as an estimate and the settled index posts after the pass.
- **Dryer batch card**: capacity, batch size, fuel, moisture in/out and heat-risk note before queuing.
- **Night alert** in the inbox: one line per affected bin with wet hours and index, linking to the bin card.
- **Entry history** one layer down in the Bin safety panel, with the "older records trimmed" notice.
- **Teaching suggestion** that opens aeration first, and only offers entry after the index falls or the player explicitly asks for an inspection.

Primary flow: Storage desk -> bin card climbs -> suggestion `Cool this bin` -> aeration preview -> confirm -> index falls below 60 -> only then `Inspect bin` -> gates -> denial or ticket -> history.

## Data and server needs

- A `binSafetyStatus` projection per lot: `binDustFireRisk`, advisory and loss-risk bands, moisture, grain temperature, RH, wet hours/limit, grade and enabling tool (`bin-entry.ts:302-349`).
- The structure dust load and its advisory/refusal thresholds (`infrastructure-assets.ts:2017-2110`), so the structure card can show what feeds an explosion.
- Gate results with pass/fail/assumed and reasons from `resolveBinEntrySafety` (`bin-entry.ts:63-128`), plus observer availability from the crew projection.
- Aeration projection: equilibrium moisture, fan cost, index before/after (`drying.ts:1192-1210`; `storage.ts:1698-1740`).
- Dryer batch preview: fuel, hours, moisture in/out and heat share (`drying.ts` dryer helpers; `storage.ts:2377-2379`).
- Probe timestamps and the ambient RH the index used; if a probe age is unpublished, say `timestamp unavailable`.
- Entry history from the capped `binEntries` state (`bin-entry.ts:131-142`).

## Accessibility

- Keyboard path: bin list -> bin card -> safety panel -> entry dialog -> confirm, focus returning to the bin card on close.
- The five gates are announced as a list of state plus reason, not coloured dots; colour is never the only channel.
- Quantities carry units and tabular figures; the index, moisture and bushels are readable at a glance and copy as text without formatting.
- Reduced motion: the index gauge snaps to its value and the amber pulse becomes a static border.
- Plain copy: "mycotoxin", "dust-fire index" and "wet-holding hours" get a one-time explanation in the player's words.

## Player mental model and learnability

- **Prerequisites:** grain keeps better cool and dry, and a bin is a confined space.
- **Likely misconception:** "If the door opens and it smells like grain, I can go in" - the fix is that gates check breathing air, crust, harness, observer and certification, while the index is about fire and spoilage; a low index does not clear entry.
- **First success:** running aeration and watching the index fall below the 60 line while the wet-hours counter stops.
- **Teaching order:** read the bin -> aerate -> watch the index -> understand wet holding -> meet the gates -> be refused once -> see a high-risk cost or choose not to enter -> follow the grade to sale.
- **Safe practice:** practice mode with a low-value lot, a guided safe inspection and a denial walkthrough that clears one gate at a time.

## Usability risks

- **The dust-fire index is read as permission to enter** - prevention: the dialog separates grain risk from entry safety in two labelled blocks; recovery: a denial lists each gate with its reason, never just "not allowed".
- **A denied entry looks like a bug** - prevention: every gate row names the missing item and the enabling action; recovery: links to assign observer, the harness shop or aeration.
- **The index looks like an exact measurement** - prevention: label it an advisory index from persisted probes, show the timestamp and say "last reading 2 days ago" when stale; recovery: the history shows how it moved.
- **Smoke damage surprises at sale** - prevention: the lot card keeps the grade and the applied loss visible after entry; recovery: the sale preview reconciles grade, dockage and price in one ticket.

## Emotional experience and pacing

- **Before:** responsible and a little apprehensive - the bin is warm and the player knows it.
- **During:** focused and careful; the gate checklist should feel like a pre-flight check, not a slot machine.
- **After:** relief when the index falls or the entry is clean; weight, not shock, when grain is lost.
- **Peak and ending:** the peak is aeration settling the index below the line; the ending is the sale ticket showing the grade. Remove jump-scare danger, gore, and any punishment for doing the safe thing.

## Juice and feedback moments

- **Dust-fire index falls after aeration** (level 2): the gauge eases down through the 60 line and the card shifts from amber to neutral; reduced motion: final value with a 150 ms highlight; sound: a low fan hum, opt-in.
- **Entry gates close one by one** (level 1): each gate row stamps with a check or a reason in sequence; reduced motion: all rows at once; sound: none.
- **Smoke-damage regrade** (level 3, milestone): the lot ticket flips to smoke_damaged while bushels and value settle; reduced motion: static ticket; sound: one muted low note, opt-in, never a boom.

## Open questions

- Is the dust-fire index better as 0-100 with the 60 line, or as a band with the number one layer down?
- How early should wet-holding hours be warned about relative to the index crossing?
- Does a smoke-damaged lot need a salvage or insurance path to stay fair after one risky choice?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The bin card shows moisture, temperature, RH, the dust-fire index with its 60 threshold, wet-holding hours and spoilage, all with units.
- [ ] The entry dialog lists every gate with pass, fail or assumed and a plain reason, and an assumed oxygen value is visually distinct from a probe reading.
- [ ] A player-supplied oxygen, harness, observer or "not crusted" claim is never shown as accepted.
- [ ] The index readout is labelled advisory with its probe timestamp, and a stale reading says it is stale.
- [ ] Aeration and drying preview their cost and projected index, and the settled index posts afterwards.
- [ ] An entry above the threshold previews the 10% value and 2% bushel loss and the smoke_damaged regrade, and the ticket reconciles afterward.
- [ ] Denied entries stay in the journal with the enabling action.

## Core dependencies (out of scope)

- The dust-fire index curve, loss threshold and share, and the mycotoxin moisture/temperature curve are engine calibration (`bin-entry.ts`, `drying.ts`); the UI displays them and never recomputes them.
- The confined-space gate decision (oxygen, crust, harness, observer, certification) is engine authority; the UI renders the decision and its reasons.
- A seeded night dust-fire event does not yet exist; the UI must not stage a fire animation the simulation cannot produce.
- Lot value, regrade and bushel settlement at sale are engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The bin card does not exist: the Storage desk shows a lot passport and a risk table, but no dust-fire gauge, threshold line, mycotoxin, spoilage bushels or probe age (`storage-desk.tsx:82-141,383-447`).
  - Ambient humidity is available in the weather projection (`observation.ts:1118-1135`) yet is never paired with a bin, so the humidity factor in `binDustFireRisk` is invisible (`bin-entry.ts:175-177`).
  - The `Bin safety` panel and `Enter bin` dialog are absent; `enter_bin` is a Manual action buried inside `manage_storage` (`storage.ts:2374-2376`).
  - The five gates (oxygen, crust, harness, observer, certification) are resolved by the engine (`bin-entry.ts:63-128`), but the player only sees a code and reasons after a failed call.
  - An assumed oxygen value is never explained; the engine's fresh-air default (`bin-entry.ts:34-38,69-75`) would read as a real measurement if shown raw.
  - There is no worst-case preview: the loss threshold, value share and quantity share (`bin-entry.ts:144-152`) are engine constants the player never sees.
  - Aeration and drying have no preview, cost, equilibrium target or projected index in the client.
  - The `bin-heating` suggestion sends the player to `store-grain` instead of an aeration or inspection action (`suggestions.ts:27,213-217`), which teaches the wrong next step.
  - Entry history is invisible even though the engine keeps the last 40 records (`bin-entry.ts:141-142`).
  - The structure card shows `heating`, `wet holding` and `sample grade?` badges (`storage-desk.tsx:349-357`), but not the structure dust load that feeds the explosion draw (`infrastructure-assets.ts:2017-2110`).
  - Glossary terms cover moisture and mycotoxin (`glossary.ts:85-90,134-140`) but not the dust-fire index or confined-space entry.
- **Verification:** Wave audit 2026-12-13; spot-checked in source: the Storage desk now says when a threshold is not published (`storage-desk.tsx:290-320`) and the bin-entry humidity factor exists (`bin-entry.ts`); the dust-fire gauge and entry dialog gaps remain.
