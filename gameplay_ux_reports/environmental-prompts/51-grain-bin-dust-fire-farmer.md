# Grain-bin dust fire - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/51-grain-bin-dust-fire-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine enforces the confined-space gates, computes a dust-fire index against the 60 threshold, prices the worst-case entry loss and records denials, and the storage desk shows a lot passport with moisture, temperature, RH, wet hours, mycotoxin risk and silo heating, but no dust-fire gauge, gate checklist, entry dialog, aeration projection or in-dialog ticket reaches the dashboard.

## What the prompt asks for

- A bin card that shows moisture, grain temperature, ambient RH, the dust-fire index against its 60 threshold, mycotoxin index, wet-holding hours and spoilage bushels, with units and probe timestamps.
- Entry as a checklist, not a dare: oxygen, crusted grain, fall harness, standby observer and certification each pass, fail or assumed, with a plain reason.
- Prevention rewarded: aeration and drying visibly lower the index and hold it down, with their cost stated first.
- The worst case priced honestly before the door opens: 10% of lot value, 2% of bushels and a smoke_damaged regrade.
- Confined-space safety taught as a real rule, so a denial reads as a lesson about the bin, not a bug report.
- Two ideas kept apart: "the bin is warm" is grain quality; "the bin is safe to enter" is breathing air and fall protection.
- An entry ticket or Night line that reconciles bushels, grade and value after the fact.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin card with moisture, temp, RH, wet hours, mycotoxin | partial | partial | partial | Lot passport at `lot-quality.ts:428-505`; storage desk panel `storage-desk.tsx:168-235`; hints `storage-desk.tsx:241-352` |
| Dust-fire index against 60 | no | partial | partial | `binSafetyStatus` at `bin-entry.ts:303-352`; `get_bin_safety_status` at `infrastructure.ts:510-590`; no client reader |
| Five entry gates with reasons | no | partial | partial | `resolveBinEntrySafety` at `bin-entry.ts:63-129`; returned at `infrastructure.ts:560-575`; no gate UI |
| Player claims never accepted | partial | partial | partial | Caller values ignored and echoed at `bin-entry.ts:104-108,120-127` |
| Aeration / drying preview + settled index | no | partial | partial | `aerateStorage` at `storage.ts:1698-1740`; form fields at `action-fields.ts:715-728` lack fan hours |
| High-risk entry previews the loss | no | partial | partial | Loss settled inside `recordBinEntry` at `bin-entry.ts:393-450`; thresholds at `bin-entry.ts:145-150` |
| Denied entry stays in the journal | partial | partial | partial | Denial notice at `bin-entry.ts:250-270`; journal enabling button `journal-panel.tsx:616-627` |
| Entry history (last 40) | no | no | partial | `MAX_BIN_ENTRIES` at `bin-entry.ts:141`; no client surface |
| Transfer co-storage risk | no | partial | partial | `manage_storage` move action at `storage.ts:2085-2095`; isolation cost `storage.ts:2080-2090` |
| Oilseed stricter threshold named | partial | partial | partial | Oilseed flag at `storage-desk.tsx:312-314`; engine curve is not a separate published number |
| Empty state | partial | n/a | n/a | Storage desk copy `storage-desk.tsx:892-930` |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value or verb exists but is raw, buried, unlabelled or only in the generic tool form; no = absent from the mode.

## Gaps

- The dust-fire index never reaches a player surface. `binSafetyStatus` computes it with the 60 line (`bin-entry.ts:303-352`) and `get_bin_safety_status` returns it (`infrastructure.ts:510-590`), but no Astro component reads it (a `dust` search finds only a bedding hint) and the lot passport does not accept it (`lot-quality.ts:375-403`).
- The five gates are invisible. The desktop entry form is `manage_storage` with only action, structure, lot and target moisture (`action-fields.ts:715-728`); who enters, why, PPE, observer and acknowledgement have no controls, so the gate result can only be read after the fact from a tool result.
- The assumed-oxygen case - "no probe reading - assuming fresh air" - is engine-labelled (`bin-entry.ts:35-37`; `infrastructure.ts:577-580`) but never rendered. A player who typed `oxygenPct: 21` sees no correction even though it is ignored and echoed (`bin-entry.ts:120-127`).
- Aeration has no projection or fan-hours control. `aerateStorage` takes `airflowHours` (default 24, capped by `AERATION_MAX_AIRFLOW_HOURS_PER_CALL`) and returns the equilibrium moisture (`storage.ts:1698-1740`), but the form exposes neither hours nor equilibrium, so the humid-night lesson cannot happen.
- The dryer is only a generic verb (`action-catalog.ts:830-838`): no batch card, capacity, fuel, hours or moisture in/out.
- A high-risk entry is not previewed. The 10% value loss, 2% bushel loss and `smoke_damaged` regrade settle inside `recordBinEntry` (`bin-entry.ts:393-450`) with no pre-entry number or acknowledgement.
- Entry history is unreadable in the UI even though it is retained (`bin-entry.ts:141`).
- The bin-heating suggestion routes to `store-grain` (`suggestions.ts:30,218-230`), which is the wrong verb for a hot lot - it should offer aeration or drying.
- There is no dust-cleanup verb in the desk even though a priced sweep exists (`infrastructure-assets.ts:1987-2001`).

## Proposed UX

- **Bin card** on the Crop desk, one per lot: `BIN 3 · canola · 4,200 bu`, moisture with target, grain temperature with a probe timestamp and a `stale` chip, ambient RH, mycotoxin index, wet-holding `14 h / 24 h`, spoilage bushels, and a 0-100 dust-fire gauge with the 60 line drawn and the reading labelled `advisory`. The gauge is the only large number; everything else is a labelled row.
- **Bin safety panel** under the card: five gate rows - oxygen, crust, harness, standby observer, certification - each with `pass / fail / assumed`, an icon and one sentence. Assumed oxygen reads `No probe reading on record - assuming fresh air`, never "safe", and carries a distinct outline style.
- **Enter bin dialog** in two labelled blocks: `Grain risk` (index vs 60, moisture, wet hours) and `Entry gates` (the five rows, who enters from a worker picker, why from a three-choice list, PPE multi-select from stock, observer from a grouped free/busy picker). Below them a worst-case strip: `If you enter above 60: up to 10% of lot value, 2% of bushels, grade -> smoke_damaged`. The Confirm button reads `Enter - high risk` above the threshold and stays disabled until the acknowledgement is ticked.
- **In-dialog ticket** after an allowed entry: seal, bin, who entered, gate results, settled index, bushels/grade/value deltas, `Enter another bin` and `Done`. A refusal stays as a stage listing the failed gate and its enabling action (`Assign observer`, `Buy harness`, `Run aeration`).
- **Aeration card**: target moisture, equilibrium for today's air, current air temperature and RH, fan-hours stepper (1-24, default 4) with the cost updating, and a projected index tagged `estimate`, then the settled index after the run.
- **Dryer batch card**: capacity bu/h, batch size, fuel, hours, moisture in/out and where the lot goes after.
- **Night alert** in the inbox: one line per bin - `Bin 3 held warm grain for 14 h; dust-fire index 72, above the 60 threshold.` - with a link to the bin card.

Primary flow: bin card -> gauge and gates -> aeration or drying -> settled index -> (only with a reason) Enter dialog -> gate list and worst case -> confirm -> ticket or refusal.

## Data and server needs

- Project `binSafetyStatus` per lot (`bin-entry.ts:303-352`) into the storage desk context, plus per-structure dust load (`storageDustStatus`, `infrastructure-assets.ts:2097-2125`) and its cleanup verb.
- Publish the gate sources and assumed flags (`resolveBinEntrySafety` at `bin-entry.ts:63-129`; `entrySafety` at `infrastructure.ts:560-575`) as typed fields rather than prose.
- Add `airflowHours` to the `manage_storage` form metadata (`action-fields.ts:715-728`) and return equilibrium, fan cost and projected index from `aerateStorage` (`storage.ts:1698-1740`).
- A pre-entry loss preview from the same engine constants as `recordBinEntry` (`bin-entry.ts:145-150,393-450`), so the dialog and the settlement cannot disagree.
- An entry-history projection capped at 40 (`bin-entry.ts:141`), and notice `enablingTool` on denials so the journal can open the clearing action.
- Fix the heating suggestion target (`suggestions.ts:218-230`).

## Accessibility

- Keyboard path: bin card -> safety panel -> Enter dialog -> Review -> Confirm, with focus returning to the bin card on close.
- The five gates are announced as a list of `state plus reason`, not coloured dots; colour is never the only channel.
- All quantities carry units and tabular figures; the index, moisture and bushels can be copied as plain text with their units.
- Reduced motion: the index gauge snaps to its value and the card's amber pulse becomes a static border.
- Plain copy; `mycotoxin`, `dust-fire index` and `wet-holding hours` get a one-time tooltip in the player's own words.
- At 360 px the dialog's two-column gate/worst-case preview stacks to one column with no horizontal overflow, and Confirm and Cancel are at least 44 px.
- Axe: no serious or critical violations with the entry dialog open; each gate row's accessible name includes its state and reason, and the assumed-oxygen row is distinguishable without colour.

## Player mental model and learnability

- **Prerequisites:** grain keeps better cool and dry, and a bin is a confined space.
- **Likely misconception:** "If the door opens and it smells like grain, I can go in." The correction: the gate checks breathing air, crust, harness, observer and certification, while the dust-fire index is about fire and spoilage - a low index does not clear entry.
- **First success:** running aeration and watching the index fall below the 60 line while the wet-hours counter stops.
- **Teaching order:** read the bin -> aerate -> watch the index -> understand wet holding -> meet the gates -> be refused once -> see a high-risk entry cost, or choose not to enter -> follow the grade to sale.
- **Safe practice:** practice mode with a low-value lot, a guided safe inspection, and a denial walkthrough that clears each gate one at a time.

## Usability risks

- **The dust-fire index is read as permission to enter** - prevention: the dialog separates `Grain risk` from `Entry gates` in two labelled blocks; recovery: a denial lists each gate with its reason, never just "not allowed".
- **A denied entry looks like a bug** - prevention: every gate row names the missing item and the enabling action; recovery: links straight to assign observer, buy the harness or run aeration.
- **Trust risk: the index looks like an exact measurement** - prevention: label it advisory, computed from persisted probes, with the probe timestamp and `last reading 2 days ago` when stale; recovery: the bin history shows how it moved.
- **The smoke-damage loss surprises at sale** - prevention: the lot card keeps the grade and applied loss visible after entry; recovery: the sale preview reconciles grade, dockage and price in one ticket.
- **The aeration projection is read as settled** - prevention: an estimate tag and distinct style; recovery: the card posts the settled index after the pass.
- **The entry button looks safe because it is enabled** - prevention: above the threshold it reads `Enter - high risk` with the loss line; recovery: the worst-case preview and the acknowledgement.

## Emotional experience and pacing

- **Before:** responsible and a little apprehensive - the bin is warm and the player knows it.
- **During:** focused and careful; the gate checklist should feel like a pre-flight check, not a slot machine.
- **After:** relief when the index falls or the entry is clean; weight, not shock, when grain is lost.
- **Peak and ending:** the peak is aeration settling the index below the line; the ending is the sale ticket that shows the grade. Remove jump-scare danger, gore, and any punishment for doing the safe thing.

## Juice and feedback moments

- **Dust-fire index falls after aeration** (level 2): the gauge eases down through the 60 line and the card shifts from amber to neutral; reduced motion: final value with a 150 ms highlight; sound: a low fan hum, opt-in.
- **Entry gates close one by one** (level 1): each gate row stamps with a check or a reason in sequence; reduced motion: all rows appear at once; sound: none.
- **Smoke-damage regrade** (level 3): the lot ticket flips to `smoke_damaged` while the bushel and value lines count down to settled values; reduced motion: static ticket; sound: one muted low note, opt-in, never a boom.

## Open questions

- Is the dust-fire index better shown as 0-100 with the 60 line, or as a band (Low, Watch, High) with the number one layer down?
- How early should the game warn about accumulating wet-holding hours relative to the index crossing?
- Does a smoke-damaged lot need a salvage or insurance path to stay fair after one risky choice?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The bin card shows moisture, temperature, RH, the dust-fire index with its 60 threshold, wet-holding hours and spoilage, all with units.
- [ ] The entry dialog lists every gate with pass, fail or assumed and a plain reason, and an assumed oxygen value is visually distinct from a probe reading.
- [ ] A player-supplied oxygen, harness, observer or "not crusted" claim is never shown as accepted.
- [ ] The index readout is labelled advisory with its probe timestamp, and a stale reading says it is stale.
- [ ] Aeration and drying preview their cost and projected index, and the settled index is posted afterwards.
- [ ] An entry above the threshold previews the 10% value and 2% bushel loss and the smoke_damaged regrade, and the ticket reconciles afterward.
- [ ] Denied entries stay in the journal with the enabling action.
- [ ] Where the engine publishes a separate oilseed threshold, the card shows it; where it does not, the card shows an honest "not available for this lot" instead of a guess.
- [ ] No raw bin, lot or worker id appears; bins, lots, observers and PPE are pickers with human labels.
- [ ] Every number on the bin card and entry dialog is unit-labelled and bounded, projections are tagged estimates, and a stale probe says so.
- [ ] The entry dialog is one shell with a Review step and an in-dialog ticket or refusal stage, and Confirm is impossible without the acknowledgement above the threshold.
- [ ] At 360 px the dialog has no horizontal overflow and the gate rows are 44 px targets.
- [ ] A test names the assumed-oxygen case and asserts it never renders as "safe".

## Core dependencies (out of scope)

- The dust-fire index curve, the loss threshold and share, and the mycotoxin moisture/temperature curve are engine calibration (`bin-entry.ts:145-179`); the UI displays them and never recomputes them.
- The confined-space gate decision is engine authority (`bin-entry.ts:63-129`); the UI renders the decision and its reasons.
- No seeded Night dust-fire event is wired: `applyStorageExplosion` exists in `infrastructure-assets.ts:2309-2340` but no Night driver calls it, so the UI must not stage a fire animation the simulation cannot produce.
- Lot value, regrade and bushel settlement at sale are engine authority.
