# Grain-bin dust fire - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/51-grain-bin-dust-fire-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine enforces the confined-space gates, computes a dust-fire index against the 60 threshold, prices the worst-case entry loss and records denials, and the storage desk shows a lot passport with moisture, temperature, RH, wet hours, mycotoxin risk and silo heating, but no dust-fire gauge, gate checklist, entry dialog, aeration projection or in-dialog ticket reaches the dashboard.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/51-grain-bin-dust-fire-farmer.e2e.ts` · 12 expected · 4 unexpected · 0 flaky · 210 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The bin card shows moisture, temperature, RH, the dust-fire index with its 60… | UNEXPECTED FAIL | Error: the farm holds grain lots · expect(received).toBeGreaterThan(expected) · Expected: > 0 · Received: 0 (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-51-g-67bf3-nd-spoilage-all-with-units-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-51-g-67bf3-nd-spoilage-all-with-units-/error-context.md) |
| The entry dialog lists every gate with pass, fail or assumed and a plain reason, and an… | UNEXPECTED FAIL | Error: the oxygen gate input exists · expect(received).toBeDefined() · Received: undefined · 104 \| await expect(office.getByText('Storage status')).toBeVisible(); (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-51-g-bd2e6-tinct-from-a-probe-reading-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-51-g-bd2e6-tinct-from-a-probe-reading-/error-context.md) |
| A player-supplied oxygen, harness, observer or "not crusted" claim is never shown as… | UNEXPECTED FAIL | Error: no probe writer: the engine assumes fresh air · expect(received).toBe(expected) // Object.is equality · Expected: "engine_safe_air_default" · Received: undefined (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-51-g-0caad-is-never-shown-as-accepted-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-51-g-0caad-is-never-shown-as-accepted-/error-context.md) |
| The index readout is labelled advisory with its probe timestamp, and a stale reading… | gap holds | gap: no dust-fire index readout exists, so it carries neither an advisory label, a probe timestamp nor a stale marker; the lot atmosphere is stamped on first entry and never refreshed (GBF-05) [assertion: Error: expect(locator).toBeVisible() failed] |
| Aeration and drying preview their cost and projected index, and the settled index is… | gap holds | gap: there is no Aeration card or Dryer batch card - the manage_storage form has no fan-hours field and exposes neither the equilibrium moisture nor a projected index (action-fields.ts:715-728); aeration does settle moisture and clears the wet clock, but only after the call (stage 5) [assertion: Error: expect(locator).toBeVisible() failed] |
| An entry above the threshold previews the 10% value and 2% bushel loss and the… | gap holds | gap: no high-risk entry preview exists - the loss settles inside recordBinEntry with no pre-entry number or acknowledgement, and no ticket reconciles it (bin-entry.ts:393-450); the settled shares are 10% of lot value and 2% of bushels plus a smoke_damaged grade, with no cooldown between entries (GBF-06) [assertion: Error: expect(locator).toBeVisible() failed] |
| Denied entries stay in the journal with the enabling action | gap holds | gap: no entry denial flow exists with the failed gate and its enabling action in the journal - a denial records a BIN_ENTRY_DENIED notice naming manage_storage, not the incident the tool description promises, and the notice carries no enablingTool (GBF-04) [assertion: Error: expect(locator).toBeVisible() failed] |
| Where the engine publishes a separate oilseed threshold, the card shows it; where it… | gap holds | gap: the oilseed flag is printed but no bin card publishes an oilseed threshold or an honest "not available for this lot" state [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw bin, lot or worker id appears; bins, lots, observers and PPE are pickers with… | gap holds | gap: the Storage desk lists records by raw id, and there is no entry dialog with bin, lot, observer and PPE pickers [assertion: Error: no snake_case engine identifiers outside the allowed set] |
| Every number on the bin card and entry dialog is unit-labelled and bounded, projections… | gap holds | gap: there is no dust-fire index card or entry dialog, so units, bounds, estimate tags and stale-probe copy cannot be checked; the score itself is bounded 0-100 (stage 2) [assertion: Error: expect(locator).toBeVisible() failed] |
| The entry dialog is one shell with a Review step and an in-dialog ticket or refusal… | gap holds | gap: there is no Enter bin shell with a Review step, a ticket/refusal stage or an acknowledgement gate above the threshold [assertion: Error: expect(locator).toBeVisible() failed] |
| At 360 px the dialog has no horizontal overflow and the gate rows are 44 px targets | gap holds | gap: no entry dialog exists, so its 360 px layout and the gate-row target size cannot be verified [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the assumed-oxygen case and asserts it never renders as "safe" | UNEXPECTED FAIL | Error: expect(received).toBe(expected) // Object.is equality · Expected: "engine_safe_air_default" · Received: undefined · 292 \| // the safe-air default, never a measured reading. (artifact: ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-51-g-c7efb-s-it-never-renders-as-safe-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-023/environmental-prompts-51-g-c7efb-s-it-never-renders-as-safe-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The bin card shows moisture, temperature, RH, the dust-fire index with its 60…` fails before its gap marker: Error: the farm holds grain lots · expect(received).toBeGreaterThan(expected) · Expected: > 0 · Received: 0.
- **New truth** - `The entry dialog lists every gate with pass, fail or assumed and a plain reason, and an…` fails before its gap marker: Error: the oxygen gate input exists · expect(received).toBeDefined() · Received: undefined · 104 | await expect(office.getByText('Storage status')).toBeVisible();.
- **New truth** - `A player-supplied oxygen, harness, observer or "not crusted" claim is never shown as…` fails before its gap marker: Error: no probe writer: the engine assumes fresh air · expect(received).toBe(expected) // Object.is equality · Expected: "engine_safe_air_default" · Received: undefined.
- **New truth** - `A test names the assumed-oxygen case and asserts it never renders as "safe"` fails before its gap marker: Error: expect(received).toBe(expected) // Object.is equality · Expected: "engine_safe_air_default" · Received: undefined · 292 | // the safe-air default, never a measured reading..



### Notes

- 3 tests fail on missing entry-safety fields in the probe payload: `entrySafety['oxygenPct']` is `undefined` ("the oxygen gate input exists") and `entrySafety['oxygenSource']` is `undefined` where `engine_safe_air_default` is expected ("no probe writer: the engine assumes fresh air"), so the assumed-fresh-air source is never published.
- 1 test fails on an empty grain-lot list: `safety['lots'].length` is `0` ("the farm holds grain lots", `Expected: > 0`, `Received: 0`), so every per-lot dust-fire assertion is skipped.
<!-- test-run-evidence:end -->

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
