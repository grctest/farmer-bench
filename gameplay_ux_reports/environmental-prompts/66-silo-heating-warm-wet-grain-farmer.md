# Silo-heating warm-wet grain - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/66-silo-heating-warm-wet-grain-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported at the data layer only. The Storage desk shows a lot passport with moisture, temperature, grade, a boolean `siloHeatingRisk`, wet hours against a limit and an oilseed flag, and it honestly prints "threshold unavailable (not published)" when the number is missing (`src/_astro/src/components/game/storage-desk.tsx:287-313`). But there is no bin card with the threshold in force or ambient conditions, no nightly bushel-loss line (`src/_astro/src/components/game/day-recap-dialog.tsx:26-71`), no aeration projection or fan control — `aerate` exists only as a schema enum (`src/_astro/src/game/action-fields.ts:193`), not as a guided verb — and no loss-versus-cost reconciliation in the recap (`src/_astro/src/game/season-recap.ts:804-817`). The engine publishes none of equilibrium moisture, fan hours or air conditions, so the central fantasy of outsmarting an invisible process cannot be played.

## What the prompt asks for

- A bin card with lot moisture, grain temperature, ambient temperature and RH, wet-holding hours, a Clear/Watch/Heating flag and the threshold in force (grain or oilseed).
- A nightly bushel loss posted as a number with the reason, itemised once per affected night.
- Aeration preview showing the equilibrium moisture the fan can reach tonight, fan hours, air conditions, cost and the projected flag state.
- A settled flag after the pass, with a receipt carrying moisture and flag before → after and `Aerate another bin` before Done.
- An honest "will not help tonight" when the air is too humid, with drying or waiting as the enabled path.
- A dryer batch card with capacity, fuel, hours, moisture in/out and destination.
- The oilseed threshold shown distinctly, with a grain lot never displaying the oilseed line as if it applied.
- Transfer and co-storage checks with the wet clock continuing in both bins.
- Sale moisture dockage and grade settled once, separate from in-bin loss.
- A season summary reconciling heating bushels lost against aeration and drying cost.
- Empty state, keyboard/360 px/axe-clean access, unit-labelled tabular figures and a disabled fan with a visible reason.

## Current UX support

Legend: yes = a dedicated, labelled surface exists; partial = the value or verb exists but is raw, buried or generic; no = absent from the mode.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin card: moisture, temp, ambient, wet hours, flag | partial | partial | no | `src/_astro/src/components/game/storage-desk.tsx:247-266,287-306` shows moisture, temperature, grade and a boolean risk; ambient RH is not projected |
| Heating flag as Clear/Watch/Heating word | partial | no | no | `structureStatus` derives Heating/Watch from a risk summary (`storage-desk.tsx:97-149`); the lot has no named flag word |
| Threshold in force, grain vs oilseed | partial | no | no | Oilseed boolean and "stricter heating gate" text (`storage-desk.tsx:312-314`); grain bands in `src/_astro/src/game/lot-quality.ts:784-794,812`; no published threshold number |
| Nightly bushel loss itemised in journal | no | no | no | `day-recap-dialog.tsx:26-71` lists delegation, work and finance only; `src/_elysia/app/src/sessions/observation.ts:5223-5312` has no per-bin loss |
| Aeration preview + settled flag | no | partial | no | "Aerate" appears only as advice text (`lot-quality.ts:544-546,807,839`) and a schema enum (`action-fields.ts:193`); no fan-hours or equilibrium field |
| Humid-night "will not help" | no | no | no | No humidity gate exists in the UI; `rg "ambientRh|airHumidity|equilibrium"` finds nothing in either tree |
| Dryer batch card: capacity, fuel, hours | partial | partial | no | Server publishes `capacityBuPerHour`/`fuelLitresPerBu` (`observation.ts:4175-4197`) but no guided card exists |
| Transfer / co-storage / wet clock | partial | partial | no | Generic `move` action (`action-fields.ts:197`); no capacity check, co-storage view or clock UI |
| Sale moisture dockage + grade | yes | yes | no | `src/_astro/src/game/sale-estimate.ts:66-87`, `lot-quality.ts:48-56,108-118`; grade is settled once in the estimate |
| Season loss-vs-cost summary | no | no | no | `src/_astro/src/components/game/season-recap.tsx:158-224`; no storage enterprise (`season-recap.ts:804-817`) and no counterfactual (`795-801`) |
| Empty state | yes | n/a | n/a | `storage-desk.tsx:650-653,896-899,982-984`, `src/_astro/src/components/game/crop-desk.tsx:2198-2201` |
| Disabled fan / no power + reason | partial | no | no | Generic disabled control with a title (`storage-desk.tsx:508-509,973-975`), not a fan or power gate |
| Bounded, unit-labelled inputs | partial | partial | no | Moisture `%` 8–25 step 0.5 (`action-fields.ts:71,755-763`); no fan-hours input |
| Picker over id | no | no | no | Lot and bin ids in monospace (`storage-desk.tsx:190,456,527,682,848,916`) |

## Gaps

- **No heating flag word on the lot.** `structureStatus` (`storage-desk.tsx:97-149`) derives a structure chip from a risk summary and condition, not from lot moisture/temperature, so Clear/Watch/Heating cannot be read at the lot level.
- **No threshold in force.** When the value is missing the card says "threshold unavailable (not published)" (`storage-desk.tsx:305`); when it is an oilseed lot it says only "stricter heating gate" (`313`) with no number and no distinct grain line.
- **The nightly loss is invisible.** `nightCloseRows` (`day-recap-dialog.tsx:26-71`) has no loss, bushels, moisture or temperature rows, and the night observation (`observation.ts:5223-5312`) publishes no per-bin loss.
- **There is no aeration verb.** The catalog (`src/_astro/src/game/action-catalog.ts:748-840`) defines `store-grain`, `dry-grain` and `haul-load` but no aeration call; `aerate` is only an enum option (`action-fields.ts:193`) and advice copy.
- **No equilibrium or air conditions.** The projection whitelist (`observation.ts:505-541`) publishes `siloHeatingRisk`, `oilseed`, `moisturePct`, `grainTemperatureC` and wet hours, but no ambient temperature/RH, equilibrium moisture or fan hours; the "deliberately not projected" block (`6123-6126`) confirms the omission.
- **No humid-night lesson.** Without an air-humidity input and an "air too humid" gate, a player cannot learn that a fan may not help.
- **No dryer batch card.** Capacity and fuel are in the observation (`4175-4197`) but never assembled into a batch card with hours, moisture in/out and destination.
- **No reconciliation.** The recap has no storage enterprise (`season-recap.ts:804-817`) and explicitly refuses counterfactuals (`795-801`).
- **Raw leaks.** `enablingTool` is printed (`storage-desk.tsx:443,793`), as is a raw tool in `<code>` (`day-recap-dialog.tsx:168-172`) and a `manage_storage action:dry_batch` remedy (`sale-estimate.ts:264` via `sale-gate-banner.tsx:86,118`).

## Proposed UX

- **Bin card** on the Crop desk, one per lot: moisture with the safe-storage line, grain temperature, ambient temperature and humidity chips, a wet-hours counter `14 h / 24 h`, a Clear/Watch/Heating flag with icon and word, and the threshold in force in plain words — `Grain threshold (13.5% moisture)` or `Oilseed threshold (lower — 11%)`. The threshold row is the only one that changes between lot types; a grain lot never shows the oilseed line.
- **Night alert** in the inbox: one line per affected bin — `Bin 2 held warm grain for 14 h; 3.4 bu lost to heating at 16.8% moisture and 24 °C (flag: heating).` — with a link to the bin card and one itemisation per night.
- **Aeration card** below the bin card: current air temperature and RH, the equilibrium moisture the fan can reach tonight, hours to reach it, cost and a plain sentence — `The fan can bring this lot to 13.2% in 6 hours; the heating flag should clear.` When the air is too humid the same sentence reads `Tonight's air is 91% humidity — the fan will not help; dry the lot or wait.` Drying and waiting stay enabled.
- **Aeration dialog** in the shared `step | preview | receipt` shell (`src/_astro/src/components/game/action-dialog.tsx:115,474-506`): a bin picker by name/crop/flag, a fan-hours stepper (1–24, default from the derived equilibrium), target select (equilibrium / fixed moisture), and a preview labelled `estimate` with air conditions, projected flag and cost. The receipt repeats bin, hours, air, moisture before → after, flag before → after, cost and `Aerate another bin`.
- **Dryer batch card**: throughput, batch size bounded by lot bushels and dryer capacity, fuel, hours, moisture in/out and where the lot goes after.
- **Transfer** keeps the wet clock visible on both source and destination cards with a co-storage and capacity check before confirm.
- **Season summary** bar in the recap: heating bushels lost by bin beside aeration and drying cost, labelled settled; where a value is not published, print `not published` rather than zero (`season-recap.ts:795-801`).
- **Per-mode:** Guided Farm gets the bin card, night alert, aeration/dryer cards and receipt; Manual keeps the schema form but gains fan-hours bounds and the air-condition readout; the AI cockpit lists heating checks, lots affected, loss posted, aeration calls and the flag after each, soberly.

## Data and server needs

- Project a named heating flag (Clear/Watch/Heating), the threshold in force with its crop basis, ambient temperature and RH, and wet hours against their limit into the storage lot view (`observation.ts:505-541`) — currently only the boolean risk and wet-hours pair are published.
- Publish an aeration call with `airflowHours`, air temperature/RH, equilibrium moisture, cost and the projected flag, plus the settled values after the call; none exist today (`action-catalog.ts:748-840`, `observation.ts:505-541`).
- Add per-bin nightly loss (bushels, moisture, temperature, triggering flag) to `nightCloseView` (`observation.ts:5223-5312`) and to the day-recap rows (`day-recap-dialog.tsx:26-71`).
- Expose dryer capacity/fuel (`observation.ts:4175-4197`) as a batch card with hours and moisture in/out, and publish a transfer co-storage/capacity check.
- Add a storage/heating enterprise row to the recap (`season-recap.ts:804-817`) that reconciles loss against aeration and drying cost; keep the no-counterfactual rule.
- Replace raw `enablingTool` and tool-code strings with `toolLabel` (`src/_astro/src/game/tool-labels.ts:51-67`) on the card and banner.
- Privacy: storage conditions are farm data; no operator keys or model prompts on the card.

## Accessibility

- Keyboard path: Bin card → Aeration → fan-hours stepper → target select → Review → Confirm, with Escape closing the dialog and focus returning to the Bin card.
- Flag and moisture band carry icon, word and colour; the flag is announced as `heating flag: watch, moisture 16.2 percent, grain threshold 13.5` with the unit in the name.
- Numbers are tabular; the bushel loss is announced as a full sentence in the inbox, not only as a delta chip.
- Reduced motion: the flag flips instantly and counters jump to their values; existing reduced-motion rules suppress `fb-rise`/`fb-stamp` (`src/_astro/src/styles/global.css:216-235`).
- Plain copy for wet-holding hours, equilibrium moisture and aeration via the glossary (`src/_astro/src/game/glossary.ts:80-120`).
- At 360 px the Bin card chips wrap in one column without horizontal overflow; the fan-hours control and Confirm are 44 px targets.
- Axe serious/critical clean with the aeration dialog open; accessible names match visible labels and units, and a missing sensor reads `moisture not read`, not 0%.

## Player mental model and learnability

- **Prerequisites:** damp grain spoils and bins can be ventilated.
- **Likely misconception:** "Cold air fixes everything" or "if it is not smoking it is fine." Moisture and temperature together drive heating, the fan only works when outside air is drier, and oilseeds are less forgiving.
- **First success:** running aeration on a dry night and watching the flag go from Watch to Clear.
- **Teaching order:** moisture → temperature → wet hours → flag → fan on a dry night → fan on a humid night does nothing → drying → the oilseed threshold.
- **Safe practice:** practice mode with a small damp lot; fan cost is small and the loss bounded.

## Usability risks

- **The fan is run on a humid night and looks broken** — prevention: the aeration card states whether tonight's air can help, with equilibrium moisture; recovery: it suggests drying or waiting.
- **The heating flag is confused with dust-fire safety** — prevention: different cards, different words and a link explaining how they relate; recovery: each card explains its own threshold.
- **Trust risk: the nightly loss looks arbitrary** — prevention: itemise bushels, moisture, temperature and the flag in the Night alert; recovery: the season summary reconciles total loss against aeration cost.
- **The oilseed threshold is missed** — prevention: the threshold in force is always named on the card; recovery: an oilseed lot shows the lower line and the reason.
- **Aeration disabled with no reason** — prevention: a disabled Run fan says `no power to this bin — start the generator` with the enabling action; recovery: the journal keeps the refusal and the action that cleared it.
- **The projected flag is read as settled** — prevention: label it `estimate` and show it beside the current flag; recovery: the Night line posts the settled flag and any loss.
- **A missing moisture read is read as dry grain** — prevention: an unread sensor shows `moisture not read` and the check becomes unavailable, not 0%; recovery: the card retries and the Night pass reports what it could not evaluate.

## Emotional experience and pacing

- **Before:** mild unease — the nights are warm and the grain went in wet.
- **During:** a quiet practical routine of checking bins and running the fan, one decision each evening, on a calm level-1 decision surface.
- **After:** relief when the flag clears; a fair itemised sting when bushels are lost.
- **Peak and ending:** the peak is the flag clearing after a dry-night aeration; the ending is the loss-versus-cost bar. Remove helplessness and hidden decay.

## Juice and feedback moments

- **Heating flag clears** (level 2): the flag flips from Watch to Clear and the moisture number settles; reduced motion: instant flip; sound: a soft fan wind-down, opt-in.
- **Night loss posts** (level 2): bushels count down to the settled value while the inbox line appears; reduced motion: final number; sound: one low muted tone, opt-in.
- **Aeration on a dry night** (level 1): air-condition chips turn favourable and the equilibrium line drops; reduced motion: static values; sound: none.
- **Humid-night refusal** (level 1): the card stamps `will not help tonight`; reduced motion: static text; sound: none.

## Open questions

- Does the player understand "equilibrium moisture" better as a number or as "the fan can dry it to 13%"?
- How many nights of itemised loss change behaviour — is one enough?
- Should the oilseed threshold be taught by a first oilseed lot or by a guide card before the first one is stored?
- If the engine never publishes a separate heating threshold for a mixed lot, how should the card word the unavailable state?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive action has a preview and a confirmation ending in a receipt.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Bin card shows moisture, temperature, ambient conditions, wet hours and the flag with the threshold in force named.
- [ ] The oilseed threshold is shown distinctly; a grain lot never displays the oilseed line as if it applied.
- [ ] Nightly loss is itemised in bushels with a reason, once per affected night.
- [ ] Aeration previews whether tonight's air can help and posts the settled flag afterwards.
- [ ] The season summary reconciles heating losses against aeration and drying costs.
- [ ] Where the engine does not publish a threshold or sensor value, the card shows `not published` / `not read`, never a guess or zero.
- [ ] No raw tool name, JSON or bin id appears; bins and lots are pickers showing crop, moisture and flag.
- [ ] Fan hours are bounded, unit-labelled and defaulted from tonight's equilibrium.
- [ ] The preview shows projected flag, hours and cost before Confirm; the receipt shows settled flag and moisture.
- [ ] At 360 px the card chips wrap with no overflow, targets are 44 px, and axe is serious/critical clean with the dialog open.
- [ ] A test names the behaviour: humid-night aeration previews `will not help`, the flag settles honestly and the Night loss is itemised once.

## Core dependencies (out of scope)

- Grain and oilseed heating thresholds, the nightly loss formula and the wet-holding clock are engine calibration; the UI displays them and never recomputes them.
- Aeration equilibrium, drying capacity and lot grading are engine authority, and no aeration call or published equilibrium exists today; the UI must not invent one.
- Where the observation uses a different gate from the Night loss predicate, that is an engine consistency issue; the UI must not silently harmonise the numbers.
- Night scheduling and NAV settlement remain engine authority; no counterfactual is claimed when none was run.
